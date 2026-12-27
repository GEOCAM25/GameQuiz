-- The synthetic profile used to check the previous release is not a player.
-- Preserve its ledger and credential, but opt it out of public rankings.
UPDATE game_profiles
 SET payload=json_set(payload,'$.profile.shareProgress',json('false')), revision=revision+1
 WHERE name_key='prueba qa nube'
 AND json_extract(payload,'$.profile.name')='Prueba QA Nube'
 AND json_array_length(payload,'$.rows')=1
 AND (SELECT SUM(CAST(json_extract(value,'$.score') AS INTEGER)) FROM json_each(payload,'$.rows'))=924;
