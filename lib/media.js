// Only the uploader and recipients of an actual message may load or forward audio.
module.exports = q => {
  const get = async (id, uid, binary = false) => (await q(`SELECT ${binary ? 'a.mime,a.data' : 'a.id'} FROM media a
    WHERE a.id=$1 AND a.expires_at>now() AND (a.user_id=$2 OR
      EXISTS (SELECT 1 FROM messages m WHERE starts_with(m.body,'🎤audio:'||a.id||':')) OR
      EXISTS (SELECT 1 FROM dms d WHERE (d.from_id=$2 OR d.to_id=$2) AND starts_with(d.body,'🎤audio:'||a.id||':')) OR
      EXISTS (SELECT 1 FROM group_msgs m JOIN group_members g ON g.group_id=m.group_id AND g.user_id=$2 WHERE starts_with(m.body,'🎤audio:'||a.id||':')))`, [id, uid]))[0];
  const canSend = async (body, uid) => {
    if (!body.startsWith('🎤audio:')) return true;
    const m = /^🎤audio:(\d+):/.exec(body);
    return Boolean(m && Number.isSafeInteger(+m[1]) && await get(+m[1], uid));
  };
  return { get, canSend };
};
