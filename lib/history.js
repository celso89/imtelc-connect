module.exports = function mountHistory({ app, auth, wrap, err, q }) {
  app.get('/api/chat/:key/history', auth, wrap(async (req, res) => {
    const key = req.params.key;
    const before = req.query.before == null ? null : Number(req.query.before);
    const query = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    if (before !== null && !(Number.isSafeInteger(before) && before > 0)) return err(res, 400, 'Histórico inválido.');
    const args = [];
    const param = value => '$' + args.push(value);
    const where = [];
    const fields = 'm.id,m.body,m.created_at,m.reply_to,m.edited,m.fwd';
    let from, select;
    if (key === 'g') {
      select = `${fields},m.user_id,u.name`;
      from = 'messages m JOIN users u ON u.id=m.user_id';
    } else if (/^G[1-9]\d{0,9}$/.test(key) && Number(key.slice(1)) <= 2147483647) {
      const id = Number(key.slice(1));
      const [member] = await q('SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2', [id, req.u.id]);
      if (!member) return err(res, 404, 'Grupo não encontrado.');
      select = `${fields},m.user_id,u.name,m.group_id`;
      from = `group_msgs m JOIN users u ON u.id=m.user_id JOIN group_members x ON x.group_id=m.group_id AND x.user_id=${param(req.u.id)}`;
      where.push(`m.group_id=${param(id)}`);
    } else if (/^[1-9]\d{0,9}$/.test(key) && Number(key) <= 2147483647) {
      const me = param(req.u.id), peer = param(Number(key));
      select = `${fields},m.from_id,m.to_id,m.delivered_at,CASE WHEN m.from_id=${me} AND COALESCE((SELECT read_receipts FROM user_settings WHERE user_id=${me}),true) IS FALSE THEN NULL ELSE m.read_at END read_at`;
      from = 'dms m';
      where.push(`((m.from_id=${me} AND m.to_id=${peer}) OR (m.from_id=${peer} AND m.to_id=${me}))`);
    } else return err(res, 400, 'Conversa inválida.');
    if (typeof req.query.ids === 'string') {
      const ids = [...new Set(req.query.ids.split(',').slice(0,100).map(Number).filter(id => Number.isSafeInteger(id) && id > 0))];
      if (!ids.length) return res.json({ rows: [], more: false });
      where.push(`m.id=ANY(${param(ids)}::bigint[])`);
    }
    if (before !== null) where.push(`m.id < ${param(before)}`);
    if (query) {
      where.push(`m.body !~ '^(🎤audio:|::stk:)'`);
      where.push(`strpos(translate(lower(m.body),'áàâãäéèêëíìîïóòôõöúùûüç','aaaaaeeeeiiiiooooouuuuc'),translate(lower(${param(query)}),'áàâãäéèêëíìîïóòôõöúùûüç','aaaaaeeeeiiiiooooouuuuc'))>0`);
    }
    const limit = typeof req.query.ids === 'string' ? 100 : query ? 30 : 40;
    const rows = await q(`SELECT ${select} FROM ${from} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY m.id DESC LIMIT ${limit + 1}`, args);
    const more = rows.length > limit;
    res.json({ rows: rows.slice(0, limit), more });
  }));
};
