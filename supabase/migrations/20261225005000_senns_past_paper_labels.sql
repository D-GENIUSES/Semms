-- Show the Senns name in the source labels of the practice sets written for the app.
-- Only these exact labels change. Questions, revisions and what is published stay as they are,
-- so papers a student has already opened keep working.
begin;

update private.past_paper_bank
set draft = draft
  || case draft->>'source'
      when 'Semms-authored practice' then '{"source":"Senns-authored practice"}'::jsonb
      when 'Semms original practice set (not a past examination)' then '{"source":"Senns original practice set (not a past examination)"}'::jsonb
      else '{}'::jsonb end
  || case draft->>'sourceReference'
      when 'Original practice questions written for Semms; not an archived past paper.' then '{"sourceReference":"Original practice questions written for Senns; not an archived past paper."}'::jsonb
      else '{}'::jsonb end
where draft->>'source' in ('Semms-authored practice', 'Semms original practice set (not a past examination)')
  or draft->>'sourceReference' = 'Original practice questions written for Semms; not an archived past paper.';

update private.past_paper_versions
set document = document
  || case document->>'source'
      when 'Semms-authored practice' then '{"source":"Senns-authored practice"}'::jsonb
      when 'Semms original practice set (not a past examination)' then '{"source":"Senns original practice set (not a past examination)"}'::jsonb
      else '{}'::jsonb end
  || case document->>'sourceReference'
      when 'Original practice questions written for Semms; not an archived past paper.' then '{"sourceReference":"Original practice questions written for Senns; not an archived past paper."}'::jsonb
      else '{}'::jsonb end
where document->>'source' in ('Semms-authored practice', 'Semms original practice set (not a past examination)')
  or document->>'sourceReference' = 'Original practice questions written for Semms; not an archived past paper.';

commit;
