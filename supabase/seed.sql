-- Calendar import (Dec 2026 to Feb 2027). Re-running adds no duplicates and keeps admin edits.
-- Archive unwanted imports; a hard-deleted row returns on the next run.
insert into event_categories (name, color) values
 ('Examinations','#dc2626'),('Competitions','#d97706'),('Workshops','#059669'),('Seminars','#0891b2'),
 ('Academic Activities','#2563eb'),('Assignments','#7c3aed'),('Project Deadlines','#db2777'),
 ('Club Activities','#65a30d'),('Other','#64748b')
on conflict (name) do nothing;

insert into projects (name) values ('SLIOT'),('Robogames'),('Devthon'),('Maze Runner'),('MazeMaster')
on conflict (name) do nothing;

-- Exact dates: title, category, project, start, end, start time, end time, venue, deadline type, description
insert into events (import_key, title, category_id, project_id, start_date, end_date, start_time, end_time, venue, deadline_type, description)
select 'cal2627:' || v.s || ':' || v.title, v.title, c.id, p.id, v.s::date, v.e::date, v.st::time, v.et::time, v.venue, v.dt, v.descr
from (values
 ('General English I','Examinations',null,'2026-12-17','2026-12-17','09:00','11:00','Old Auditorium',null,null),
 ('Fundamentals of Mathematics','Examinations',null,'2026-12-19','2026-12-19','13:00','15:00','Old Auditorium',null,null),
 ('SLIOT: official awareness session','Seminars','SLIOT','2026-12-20','2026-12-20',null,null,null,null,null),
 ('SLIOT: proposal submission opens','Competitions','SLIOT','2026-12-21','2026-12-21',null,null,null,null,null),
 ('Robogames: preliminary round task revealed','Competitions','Robogames','2026-12-24','2026-12-24',null,null,null,null,null),
 ('Devthon: proposal submission','Project Deadlines','Devthon','2026-12-24','2026-12-31',null,null,null,'submission',null),
 ('Communication Skills I','Examinations',null,'2026-12-28','2026-12-28','09:00','11:00','Old Auditorium',null,null),
 ('Academic Integrity','Examinations',null,'2026-12-30','2026-12-30','09:00','10:30','Old Auditorium',null,null),
 ('Statistics & Probability Theory','Examinations',null,'2027-01-02','2027-01-02','09:00','11:00','Old Auditorium',null,null),
 ('SLIOT: proposal awareness session','Seminars','SLIOT','2027-01-02','2027-01-02',null,null,null,null,null),
 ('Robogames: workshop 01, preliminary round task','Workshops','Robogames','2027-01-02','2027-01-07',null,null,null,null,null),
 ('Fundamentals of Information Systems','Examinations',null,'2027-01-04','2027-01-04','09:00','11:00','Old Auditorium',null,null),
 ('Structured Programming Techniques','Examinations',null,'2027-01-06','2027-01-06','09:00','11:00','Old Auditorium',null,null),
 ('Theories of Information Systems','Examinations',null,'2027-01-08','2027-01-08','09:00','11:00','Old Auditorium',null,null),
 ('MazeMaster 2027','Competitions','MazeMaster','2027-01-09','2027-01-09','08:00','18:00','Uva Wellassa University',null,null),
 ('Maze Runner: preliminary round video submission','Project Deadlines','Maze Runner','2027-01-09','2027-01-16',null,null,null,'submission',null),
 ('Foundations of Web Technologies','Examinations',null,'2027-01-11','2027-01-11','09:00','10:30','Old Auditorium',null,null),
 ('SLIOT: proposal submission closes','Project Deadlines','SLIOT','2027-01-11','2027-01-11',null,null,null,'submission',null),
 ('Robogames: preliminary task deadline','Project Deadlines','Robogames','2027-01-12','2027-01-12',null,null,null,'submission',null),
 ('Personal Productivity with IT','Examinations',null,'2027-01-13','2027-01-13','09:00','10:30','Old Auditorium',null,null),
 ('Devthon: UI/UX submission','Project Deadlines','Devthon','2027-01-13','2027-01-13',null,null,null,'submission',null),
 ('Devthon: UI/UX session','Workshops','Devthon','2027-01-16','2027-01-16',null,null,null,null,null),
 ('Computer System Organization','Examinations',null,'2027-01-18','2027-01-18','13:00','15:00','Old Auditorium',null,null),
 ('Structured Programming Practicum','Examinations',null,'2027-01-20','2027-01-20','08:30','16:30','FOC Lab / CIS Lab',null,'Sessions: 8.30–10.30 am, 11.30 am–1.30 pm, 2.30–4.30 pm'),
 ('SLIOT: video submission opens','Competitions','SLIOT','2027-01-21','2027-01-21',null,null,null,null,null),
 ('Devthon: semifinals','Competitions','Devthon','2027-02-01','2027-02-13',null,null,null,null,null),
 ('Devthon: web development session and panel discussion','Workshops','Devthon','2027-02-06','2027-02-06',null,null,null,null,null),
 ('SLIOT: video submission closes','Project Deadlines','SLIOT','2027-02-06','2027-02-06',null,null,null,'submission',null),
 ('SLIOT: semifinalists announced','Competitions','SLIOT','2027-02-17','2027-02-17',null,null,null,null,null),
 ('SLIOT: pre-semifinals workshop','Workshops','SLIOT','2027-02-21','2027-02-21',null,null,null,null,null),
 ('Robogames: finalists announced and final task revealed','Competitions','Robogames','2027-02-26','2027-02-26',null,null,null,null,null),
 ('SLIOT: semifinals','Competitions','SLIOT','2027-02-27','2027-02-27',null,null,null,null,null),
 ('Devthon: grand finale','Competitions','Devthon','2027-02-27','2027-02-27',null,null,null,null,null)
) as v(title, cat, proj, s, e, st, et, venue, dt, descr)
join event_categories c on c.name = v.cat
left join projects p on p.name = v.proj
on conflict (import_key) do nothing;

-- Tentative dates: no day is invented
insert into events (import_key, title, category_id, project_id, date_precision, date_label, approx_month, deadline_type)
select 'cal2627:' || v.label || ':' || v.title, v.title, c.id, p.id, 'approximate', v.label, v.m::date, v.dt
from (values
 ('Robogames: semifinalists announced and task revealed','Competitions','Late January','2027-01-01',null),
 ('Robogames: semifinal task deadline','Project Deadlines','Mid February','2027-02-01','submission')
) as v(title, cat, label, m, dt)
join event_categories c on c.name = v.cat
join projects p on p.name = 'Robogames'
on conflict (import_key) do nothing;
