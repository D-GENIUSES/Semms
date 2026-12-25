-- Five more games: Ayo, Pour, Lights on, Word hunt and Target. Pairs and Arrow maze keep their rules and records.
-- Rules match packages/core/src/play-board.ts. Boards come from scripts/play-game-levels.mjs.
alter table private.puzzle_levels add column extra jsonb;
alter table private.puzzle_levels drop constraint if exists puzzle_levels_game_check;
alter table private.puzzle_levels add constraint puzzle_levels_game_check check(game in ('arrows','pairs','ayo','pour','lights','words','target'));

insert into private.puzzle_levels(id,game,ordinal,version,width,height,cells,paths,extra) values
('ayo-01','ayo',1,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":1,"slip":6}'::jsonb),
('ayo-02','ayo',2,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":1,"slip":3}'::jsonb),
('ayo-03','ayo',3,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":1,"slip":0}'::jsonb),
('ayo-04','ayo',4,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":2,"slip":2}'::jsonb),
('ayo-05','ayo',5,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":2,"slip":0}'::jsonb),
('ayo-06','ayo',6,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":3,"slip":1}'::jsonb),
('ayo-07','ayo',7,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":4,"slip":0}'::jsonb),
('ayo-08','ayo',8,1,6,2,'[4,4,4,4,4,4,4,4,4,4,4,4]'::jsonb,null,'{"depth":5,"slip":0}'::jsonb),
('pour-01','pour',1,1,5,4,'[0,1,2,2,0,2,1,1,0,1,0,2,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-02','pour',2,1,5,4,'[1,1,0,1,0,2,2,2,0,2,1,0,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-03','pour',3,1,5,4,'[1,2,1,0,0,0,0,1,2,1,2,2,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-04','pour',4,1,5,4,'[1,0,1,1,2,2,2,0,1,0,2,0,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-05','pour',5,1,6,4,'[1,1,0,2,2,3,0,0,3,3,2,0,1,3,2,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-06','pour',6,1,6,4,'[0,3,1,2,3,3,2,1,2,1,3,1,0,0,2,0,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-07','pour',7,1,6,4,'[1,0,2,2,1,0,0,2,2,3,0,1,1,3,3,3,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-08','pour',8,1,6,4,'[0,0,2,2,3,1,3,3,1,1,2,0,2,3,0,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-09','pour',9,1,7,4,'[3,3,0,4,2,1,0,2,4,1,3,2,3,1,0,4,4,2,0,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-10','pour',10,1,7,4,'[4,2,1,2,4,4,3,4,0,1,0,0,0,3,2,1,2,1,3,3,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-11','pour',11,1,7,4,'[0,2,3,0,3,1,2,0,4,1,4,3,1,4,2,1,0,3,4,2,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-12','pour',12,1,7,4,'[2,1,0,2,3,4,1,0,2,3,2,4,4,0,0,1,3,4,1,3,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-13','pour',13,1,8,4,'[5,1,2,0,1,2,4,5,3,0,4,2,0,5,0,3,3,3,5,2,1,1,4,4,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-14','pour',14,1,8,4,'[5,5,0,3,4,4,3,0,1,1,5,2,4,0,1,5,1,3,0,4,2,3,2,2,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-15','pour',15,1,8,4,'[2,3,5,1,3,2,5,4,3,4,0,2,4,0,1,0,1,5,0,1,4,5,3,2,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-16','pour',16,1,8,4,'[5,3,1,5,3,4,1,2,2,0,1,3,0,2,5,4,4,0,2,0,4,1,3,5,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-17','pour',17,1,9,4,'[4,0,6,0,5,0,4,5,5,2,4,3,3,6,3,2,0,1,6,3,2,1,1,6,5,2,1,4,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-18','pour',18,1,9,4,'[6,2,4,6,0,1,5,1,4,5,5,6,3,0,4,3,0,0,3,2,5,3,4,6,2,1,2,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-19','pour',19,1,9,4,'[0,6,2,6,3,1,4,4,5,0,4,3,4,0,2,2,1,5,1,2,3,5,5,6,6,0,1,3,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-20','pour',20,1,9,4,'[0,4,4,0,2,6,4,1,6,0,5,2,1,1,4,3,5,5,3,2,2,3,5,0,6,1,6,3,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-21','pour',21,1,10,4,'[6,2,1,2,1,7,3,1,3,0,3,0,5,2,0,0,7,1,5,4,6,6,7,4,6,4,3,7,2,5,4,5,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-22','pour',22,1,10,4,'[6,7,4,7,2,5,1,6,4,4,0,0,7,3,1,1,6,2,2,6,3,0,5,4,2,5,0,3,1,7,3,5,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-23','pour',23,1,10,4,'[0,3,6,5,5,7,4,7,0,4,1,7,2,2,0,6,4,3,1,4,7,3,5,1,0,6,2,2,5,3,6,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-24','pour',24,1,10,4,'[1,7,1,5,3,6,0,7,0,6,4,0,1,4,5,5,7,0,5,4,4,2,3,2,3,2,1,2,3,6,6,7,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-25','pour',25,1,11,4,'[5,7,1,5,7,0,8,4,8,7,1,0,2,5,3,2,7,5,1,1,8,4,6,3,6,6,3,6,0,8,2,0,2,4,3,4,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-26','pour',26,1,11,4,'[5,1,6,5,3,1,1,3,4,4,2,0,7,4,8,0,6,5,6,5,8,7,8,6,3,0,2,2,7,0,3,2,8,4,1,7,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-27','pour',27,1,11,4,'[1,5,7,1,4,6,2,8,2,6,4,5,4,0,6,2,3,8,8,8,0,4,1,3,3,5,7,5,1,0,6,0,7,3,2,7,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-28','pour',28,1,11,4,'[2,2,1,5,2,5,8,6,6,1,0,7,7,2,6,3,4,3,7,3,0,3,4,0,1,8,7,6,4,0,8,8,5,4,5,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-29','pour',29,1,11,4,'[2,1,5,6,2,3,4,8,7,7,8,3,8,6,1,6,5,4,1,6,0,0,0,5,3,7,7,0,2,4,1,4,5,8,2,3,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('pour-30','pour',30,1,11,4,'[1,5,4,0,2,4,4,6,5,3,1,1,5,8,0,6,6,7,2,7,7,2,3,3,2,6,8,8,7,0,5,8,3,4,0,1,-1,-1,-1,-1,-1,-1,-1,-1]'::jsonb,null,null),
('lights-01','lights',1,1,3,3,'[0,0,1,1,1,1,0,0,1]'::jsonb,null,null),
('lights-02','lights',2,1,3,3,'[1,1,0,0,0,1,1,0,1]'::jsonb,null,null),
('lights-03','lights',3,1,3,3,'[1,0,1,1,1,0,1,0,0]'::jsonb,null,null),
('lights-04','lights',4,1,3,3,'[1,0,1,1,0,1,0,0,0]'::jsonb,null,null),
('lights-05','lights',5,1,3,3,'[1,1,0,0,0,0,1,0,1]'::jsonb,null,null),
('lights-06','lights',6,1,4,4,'[0,0,1,1,1,1,0,0,0,1,0,1,0,0,1,1]'::jsonb,null,null),
('lights-07','lights',7,1,4,4,'[0,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1]'::jsonb,null,null),
('lights-08','lights',8,1,4,4,'[0,0,1,1,0,0,0,1,0,0,1,0,0,1,1,1]'::jsonb,null,null),
('lights-09','lights',9,1,4,4,'[0,1,1,0,1,0,0,1,1,0,0,1,0,1,1,0]'::jsonb,null,null),
('lights-10','lights',10,1,4,4,'[0,0,0,1,0,1,1,0,1,1,1,1,0,0,0,1]'::jsonb,null,null),
('lights-11','lights',11,1,4,4,'[1,0,1,0,1,0,0,1,0,0,0,1,0,0,0,0]'::jsonb,null,null),
('lights-12','lights',12,1,4,4,'[0,1,0,0,0,0,1,1,0,0,0,0,0,0,0,0]'::jsonb,null,null),
('lights-13','lights',13,1,5,5,'[1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,0,0,0,0,1,1,1,0,0,0]'::jsonb,null,null),
('lights-14','lights',14,1,5,5,'[1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,0,0,0,1,1,0,1,1,1,0]'::jsonb,null,null),
('lights-15','lights',15,1,5,5,'[0,0,0,0,0,1,1,0,0,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1]'::jsonb,null,null),
('lights-16','lights',16,1,5,5,'[1,1,0,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1,0,1,1]'::jsonb,null,null),
('lights-17','lights',17,1,5,5,'[0,1,0,0,1,0,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,0,1,0,0]'::jsonb,null,null),
('lights-18','lights',18,1,5,5,'[0,1,1,0,1,0,1,0,1,1,1,0,1,0,0,1,0,0,1,1,1,0,0,0,0]'::jsonb,null,null),
('lights-19','lights',19,1,5,5,'[1,1,0,0,1,0,1,1,0,1,0,1,1,1,1,0,0,0,1,1,1,1,1,1,1]'::jsonb,null,null),
('lights-20','lights',20,1,5,5,'[0,1,1,1,0,1,1,0,1,1,0,0,1,0,0,0,0,1,0,1,1,0,0,1,0]'::jsonb,null,null),
('lights-21','lights',21,1,5,5,'[1,1,0,0,1,0,0,1,0,1,1,0,0,0,0,0,0,0,1,1,0,1,0,0,1]'::jsonb,null,null),
('lights-22','lights',22,1,5,5,'[1,1,0,1,0,0,1,1,1,1,0,1,1,0,0,0,1,1,0,1,0,1,0,0,1]'::jsonb,null,null),
('lights-23','lights',23,1,5,6,'[1,0,1,1,0,0,1,1,0,1,1,1,1,0,0,0,1,0,1,0,1,0,1,1,1,1,0,1,1,1]'::jsonb,null,null),
('lights-24','lights',24,1,5,6,'[1,1,0,1,0,0,1,1,1,0,1,1,0,0,0,1,1,1,0,1,0,0,0,0,0,0,0,1,0,1]'::jsonb,null,null),
('lights-25','lights',25,1,5,6,'[0,1,1,1,0,0,0,0,0,0,1,0,1,0,0,0,1,0,1,1,1,0,0,0,1,0,1,0,0,0]'::jsonb,null,null),
('lights-26','lights',26,1,5,6,'[1,1,0,0,1,1,0,0,1,0,0,0,0,0,1,0,1,1,1,1,0,1,1,1,1,0,0,1,1,0]'::jsonb,null,null),
('lights-27','lights',27,1,5,6,'[0,0,0,0,0,0,1,0,1,1,1,1,1,1,0,1,0,1,1,1,0,1,1,0,0,1,1,0,0,0]'::jsonb,null,null),
('lights-28','lights',28,1,5,6,'[0,1,1,1,0,1,1,0,1,0,1,0,0,1,1,0,1,1,1,1,0,0,1,0,1,0,0,0,1,1]'::jsonb,null,null),
('lights-29','lights',29,1,5,6,'[0,1,0,1,0,1,1,0,0,0,1,1,1,1,1,1,1,0,1,0,1,1,1,0,1,1,0,1,1,0]'::jsonb,null,null),
('lights-30','lights',30,1,5,6,'[1,0,0,0,1,1,1,1,0,0,0,1,1,0,1,0,0,1,1,1,1,0,1,0,1,0,0,1,1,1]'::jsonb,null,null),
('words-01','words',1,1,8,8,'[11,8,1,17,0,17,24,18,3,10,11,5,7,12,14,2,4,11,4,0,14,0,6,2,6,14,2,2,18,19,18,0,17,20,19,20,19,17,7,21,4,1,20,11,4,8,10,18,4,8,17,19,11,2,20,22,6,22,4,24,0,12,13,5]'::jsonb,'[[10,18,26,34,42,50,58],[13,21,29,37,45,53],[8,16,24,32,40,48],[12,20,28,36,44,52],[11,19,27,35,43,51,59],[0,1,2,3,4,5,6]]'::jsonb,'{"title":"On campus","clues":["A class given by a lecturer","The number that identifies each student","What you earn when you graduate","Where many students live","A group of related departments","Where you go to read quietly"]}'::jsonb),
('words-02','words',2,1,8,8,'[5,11,8,21,4,17,11,2,15,14,1,17,0,8,13,15,8,20,11,20,13,6,18,24,10,8,3,13,4,24,5,24,11,13,21,6,8,14,18,0,22,14,19,21,2,1,10,24,10,22,7,13,0,21,8,11,1,7,4,0,17,19,13,18]'::jsonb,'[[1,2,3,4,5],[10,11,12,13,14],[18,19,20,21,22],[24,25,26,27,28,29],[38,46,54,62],[57,58,59,60,61]]'::jsonb,'{"title":"The body","clues":["Makes bile","Controls the nervous system","You breathe with these","Filters blood to make urine","The largest organ","Pumps blood"]}'::jsonb),
('words-03','words',3,1,8,8,'[0,15,14,18,20,13,13,13,22,25,0,10,11,2,0,8,14,20,1,6,3,4,8,6,12,12,20,21,4,10,17,4,8,0,9,7,0,12,0,17,1,1,0,10,0,13,14,10,22,7,5,17,1,5,7,5,8,0,19,15,5,22,3,19]'::jsonb,'[[6,14,22,30,38],[10,18,26,34,42],[7,15,23,31,39],[43,44,45,46],[2,3,4,5],[9,17,25,33]]'::jsonb,'{"title":"Nigeria","clues":["The money we spend","The capital city","The longest river in the country","Northern city known for its old dye pits","State with a sacred grove in Osogbo","Famous rock on the road to Abuja"]}'::jsonb),
('words-04','words',4,1,8,8,'[10,1,4,0,10,4,17,1,5,11,0,18,10,6,12,5,17,12,10,17,12,5,0,20,6,14,6,6,11,4,18,13,24,6,5,21,0,15,20,13,18,1,20,17,4,19,19,4,1,1,22,12,8,20,22,11,15,8,15,4,19,19,4,21]'::jsonb,'[[15,23,31,39,47,55],[1,2,3,4,5,6],[41,42,43,44,45,46,47],[56,57,58,59,60,61,62],[8,9,10,11,12],[24,25,26,27,28,29,30]]'::jsonb,'{"title":"In the lab","clues":["Holds the filter paper","Glass container with a pouring lip","Measures the liquid you add in a titration","Moves a small, exact amount of liquid","Cone-shaped glass container","Protect your eyes"]}'::jsonb),
('words-05','words',5,1,8,8,'[0,18,18,4,19,11,1,24,4,11,2,0,3,19,20,24,8,14,14,13,8,0,3,6,12,0,17,5,19,20,6,11,10,13,14,24,19,3,4,4,10,17,18,5,0,8,19,2,15,19,7,6,23,19,0,7,1,1,0,4,8,12,14,5]'::jsonb,'[[0,1,2,3,4],[21,29,37,45,53],[36,44,52],[6,14,22,30,38,46],[48,41,34,27,20,13],[9,17,25,33]]'::jsonb,'{"title":"Money","clues":["Something of value that you own","A formal check of the accounts","Paid to the government","A plan for your spending","What is left after costs","Borrowed money"]}'::jsonb),
('words-06','words',6,1,8,8,'[12,14,8,12,14,8,20,19,18,4,6,20,18,8,4,6,14,20,9,24,0,14,4,0,3,17,24,14,10,10,12,17,19,22,17,0,11,22,5,17,0,10,0,17,0,11,5,8,17,19,8,3,22,5,14,15,17,4,14,14,3,5,13,5]'::jsonb,'[[18,27,36,45,54,63],[9,10,11,12,13],[8,17,26,35],[40,41,42,43,44],[0,1,2,3,4,5],[15,23,31,39,47]]'::jsonb,'{"title":"Food","clues":["Rice cooked in tomato and pepper","Soup made with melon seeds","Spicy grilled meat on a stick","Fried bean cakes","Steamed bean pudding","Grated, fermented and fried cassava"]}'::jsonb),
('words-07','words',7,1,8,8,'[2,15,15,8,23,4,11,5,17,11,20,18,8,12,10,24,1,14,4,12,4,13,17,11,14,14,20,19,10,0,0,24,2,15,24,19,13,18,22,6,24,1,24,8,4,8,1,10,19,17,1,24,18,17,5,0,1,1,18,4,17,21,4,17]'::jsonb,'[[9,17,25,33],[58,59,60,61,62,63],[50,43,36,29,22,15],[8,17,26,35,44,53],[2,3,4,5,6],[41,34,27,20]]'::jsonb,'{"title":"Computers","clues":["Code that repeats","Computer that answers other computers","Counting with only 0 and 1","Sends data between networks","The smallest dot on a screen","Eight bits"]}'::jsonb),
('words-08','words',8,1,8,8,'[17,18,10,22,2,12,8,21,1,21,2,12,20,2,8,0,12,21,0,4,8,0,18,11,3,2,17,12,14,2,14,11,3,3,1,3,13,8,19,14,7,18,14,14,3,3,14,24,10,3,13,12,20,19,15,19,0,20,14,23,24,6,4,13]'::jsonb,'[[20,28,36],[10,18,26,34,42,50],[21,29,37,45],[14,22,30,38,46,54,62],[15,23,31,39,47],[58,59,60,61,62,63]]'::jsonb,'{"title":"Chemistry","clues":["An atom with a charge","Element number 6","Has a pH below 7","Same protons, different neutrons","A mixture of metals","Element number 8"]}'::jsonb),
('words-09','words',9,1,8,8,'[14,12,4,6,3,20,9,0,2,14,20,17,19,17,14,19,7,17,7,12,18,12,4,4,4,15,1,19,1,0,8,11,2,0,21,14,7,6,19,11,20,4,19,20,19,0,19,18,18,18,4,13,19,8,22,14,12,22,21,20,5,5,0,7]'::jsonb,'[[54,53,52,51,50,49,48],[6,5,4,3,2],[15,14,13,12],[47,46,45,44,43,42,41],[8,9,10,11,12],[28,29,30,31]]'::jsonb,'{"title":"The law","clues":["Tells the court what they saw","Gives the ruling","A civil wrong, such as negligence","A written law passed by lawmakers","Where cases are heard","Lets an accused person wait outside custody"]}'::jsonb),
('words-10','words',10,1,8,8,'[14,4,2,17,14,5,22,21,17,3,24,21,20,8,15,14,1,4,2,24,8,13,15,11,8,11,10,3,17,4,18,19,19,20,4,15,24,17,13,11,11,14,12,7,19,19,4,7,19,9,2,12,13,8,11,4,24,20,11,3,20,0,7,2]'::jsonb,'[[49,41,33,25,17],[13,21,29,37,45,53,61],[0,8,16,24,32],[5,4,3,2,1],[7,15,23,31],[54,46,38,30]]'::jsonb,'{"title":"Physics","clues":["Unit of energy","Resistance to a change in motion","The path of a planet round the sun","Mass times acceleration","Unit of electric potential difference","Bends light to a focus"]}'::jsonb),
('words-11','words',11,1,8,8,'[6,11,3,6,13,22,14,2,17,4,13,4,18,14,17,15,7,21,10,15,13,4,21,17,24,14,5,20,11,20,4,7,12,13,4,8,21,13,17,7,4,12,12,7,21,22,1,15,5,8,10,10,13,8,13,22,18,18,14,24,0,18,18,4]'::jsonb,'[[63,62,61,60,59],[33,25,17,9,1],[22,30,38,46],[8,16,24,32,40],[56,49,42,35,28,21],[15,14,13,12,11]]'::jsonb,'{"title":"Writing","clues":["A short piece on one subject","A long story in prose","A doing word","Cat and hat do this","Compares using like or as","Writing that is not poetry"]}'::jsonb),
('words-12','words',12,1,8,8,'[4,2,20,8,21,2,7,17,17,2,22,6,0,3,3,14,14,11,0,19,11,4,3,19,18,8,15,21,0,18,24,0,8,12,21,5,12,4,6,20,14,0,8,15,6,17,1,16,13,19,12,19,0,19,11,4,3,4,0,0,12,20,12,6]'::jsonb,'[[0,8,16,24,32,40,48],[13,21,29,37,45,53],[22,21,20,19,18],[60,52,44,36,28],[9,17,25,33,41,49,57],[55,47,39,31,23,15,7]]'::jsonb,'{"title":"The Earth","clues":["Soil worn away by wind and water","Land with very little rain","Where a river splits before the sea","Melted rock below the ground","Weather over many years","The line at zero degrees latitude"]}'::jsonb),
('words-13','words',13,1,8,8,'[18,20,4,11,2,20,13,13,20,24,8,7,12,19,17,14,4,1,8,4,8,8,15,18,13,22,11,13,19,18,4,12,25,20,21,4,14,18,22,14,24,8,15,6,18,20,21,18,12,20,11,0,8,4,17,8,4,6,15,6,18,20,24,18]'::jsonb,'[[13,21,29,37,45,53],[12,20,28,36,44,52,60],[16,24,32,40,48,56],[6,5,4,3,2,1,0],[15,23,31,39,47,55,63],[43,35,27,19]]'::jsonb,'{"title":"The cell","clues":["A group of similar cells","Division into two matching cells","Protein that speeds up a reaction","Holds most of the DNA","Water moving across a membrane","A section of DNA for one trait"]}'::jsonb),
('words-14','words',14,1,8,8,'[8,15,17,8,12,4,20,19,23,8,17,19,0,12,2,21,10,3,7,15,24,10,15,18,24,11,21,4,2,19,14,17,17,0,3,8,20,18,3,13,1,13,0,8,3,4,12,8,5,0,11,7,17,20,15,11,3,14,8,19,0,17,11,12]'::jsonb,'[[46,45,44,43,42,41],[26,27,28,29,30,31],[32,33,34,35,36,37],[61,60,59,58,57],[1,2,3,4,5],[13,12,11,10,9,8]]'::jsonb,'{"title":"Maths","clues":["The middle value","Has size and direction","Centre to the edge of a circle","Compares two amounts","Divides only by 1 and itself","Numbers set out in rows and columns"]}'::jsonb),
('words-15','words',15,1,8,8,'[4,4,19,14,21,11,2,17,17,17,2,19,14,15,20,13,2,24,4,17,7,13,11,18,11,10,13,4,14,14,19,3,17,20,18,0,19,17,20,2,12,18,20,19,2,12,17,22,17,6,18,24,4,8,4,14,10,8,13,18,7,8,15,7]'::jsonb,'[[11,19,27,35,43,51],[4,3,2,1],[56,57,58,59,60,61,62],[21,29,37,45],[10,18,26,34,42,50],[6,14,22,30,38,46,54]]'::jsonb,'{"title":"Society","clues":["An agreement between countries","What you cast in an election","Ties of blood and marriage","What a group sees as usual behaviour","An official count of people","Shared customs and beliefs"]}'::jsonb),
('target-01','target',1,1,3,null,'[5,6,2]'::jsonb,null,'{"target":18}'::jsonb),
('target-02','target',2,1,3,null,'[8,3,2]'::jsonb,null,'{"target":22}'::jsonb),
('target-03','target',3,1,3,null,'[4,9,2]'::jsonb,null,'{"target":11}'::jsonb),
('target-04','target',4,1,3,null,'[6,8,3]'::jsonb,null,'{"target":10}'::jsonb),
('target-05','target',5,1,3,null,'[3,2,5]'::jsonb,null,'{"target":13}'::jsonb),
('target-06','target',6,1,3,null,'[2,7,4]'::jsonb,null,'{"target":10}'::jsonb),
('target-07','target',7,1,4,null,'[9,11,4,3]'::jsonb,null,'{"target":83}'::jsonb),
('target-08','target',8,1,4,null,'[2,7,5,12]'::jsonb,null,'{"target":87}'::jsonb),
('target-09','target',9,1,4,null,'[2,10,6,4]'::jsonb,null,'{"target":10}'::jsonb),
('target-10','target',10,1,4,null,'[8,5,9,3]'::jsonb,null,'{"target":57}'::jsonb),
('target-11','target',11,1,4,null,'[4,12,5,10]'::jsonb,null,'{"target":33}'::jsonb),
('target-12','target',12,1,4,null,'[7,5,2,9]'::jsonb,null,'{"target":10}'::jsonb),
('target-13','target',13,1,4,null,'[10,7,8,2]'::jsonb,null,'{"target":86}'::jsonb),
('target-14','target',14,1,4,null,'[11,12,2,6]'::jsonb,null,'{"target":84}'::jsonb),
('target-15','target',15,1,4,null,'[3,10,4,6]'::jsonb,null,'{"target":48}'::jsonb),
('target-16','target',16,1,4,null,'[4,9,11,3]'::jsonb,null,'{"target":72}'::jsonb),
('target-17','target',17,1,4,null,'[10,6,7,2]'::jsonb,null,'{"target":78}'::jsonb),
('target-18','target',18,1,4,null,'[7,9,4,12]'::jsonb,null,'{"target":66}'::jsonb),
('target-19','target',19,1,5,null,'[9,8,11,3,10]'::jsonb,null,'{"target":49}'::jsonb),
('target-20','target',20,1,5,null,'[8,4,6,12,3]'::jsonb,null,'{"target":70}'::jsonb),
('target-21','target',21,1,5,null,'[6,9,8,10,4]'::jsonb,null,'{"target":59}'::jsonb),
('target-22','target',22,1,5,null,'[5,9,2,4,8]'::jsonb,null,'{"target":97}'::jsonb),
('target-23','target',23,1,5,null,'[6,12,9,7,8]'::jsonb,null,'{"target":98}'::jsonb),
('target-24','target',24,1,5,null,'[9,4,10,8,11]'::jsonb,null,'{"target":86}'::jsonb),
('target-25','target',25,1,5,null,'[12,6,7,8,3]'::jsonb,null,'{"target":72}'::jsonb),
('target-26','target',26,1,5,null,'[9,10,12,8,4]'::jsonb,null,'{"target":41}'::jsonb),
('target-27','target',27,1,5,null,'[4,5,12,2,7]'::jsonb,null,'{"target":74}'::jsonb),
('target-28','target',28,1,5,null,'[3,5,2,8,10]'::jsonb,null,'{"target":83}'::jsonb),
('target-29','target',29,1,5,null,'[9,8,4,11,7]'::jsonb,null,'{"target":79}'::jsonb),
('target-30','target',30,1,5,null,'[8,3,9,12,5]'::jsonb,null,'{"target":90}'::jsonb);

-- Moves of one Ayo player: relay sowing, skipping the hole each lap started from.
create function private.ayo_sow(p_pits integer[],p_stores integer[],p_turn integer,p_pit integer,out pits integer[],out stores integer[])
language plpgsql immutable set search_path='' as $$
declare origin integer := p_pit; spot integer; hand integer; across integer;
begin
 pits:=p_pits;stores:=p_stores;
 for lap in 1..64 loop
 hand:=pits[origin+1];pits[origin+1]:=0;spot:=origin;
 while hand>0 loop
 spot:=(spot+1)%12;
 if spot=origin then continue; end if;
 pits[spot+1]:=pits[spot+1]+1;hand:=hand-1;
 end loop;
 if pits[spot+1]>1 then origin:=spot;continue; end if;
 across:=11-spot;
 if spot/6=p_turn and pits[across+1]>0 then
 stores[p_turn+1]:=stores[p_turn+1]+pits[across+1];pits[across+1]:=0;
 end if;
 exit;
 end loop;
end $$;

create function private.ayo_side(p_pits integer[],p_side integer) returns integer
language sql immutable set search_path='' as $$ select sum(n)::integer from unnest(p_pits[p_side*6+1:p_side*6+6]) n $$;

-- A player whose opponent has no seeds must pass some over when they can.
create function private.ayo_legal(p_pits integer[],p_stores integer[],p_turn integer,p_pit integer) returns boolean
language plpgsql immutable set search_path='' as $$
declare after_move integer[];
begin
 if p_pit/6<>p_turn or p_pits[p_pit+1]=0 then return false; end if;
 if private.ayo_side(p_pits,1-p_turn)>0 then return true; end if;
 select s.pits into after_move from private.ayo_sow(p_pits,p_stores,p_turn,p_pit) s;
 return private.ayo_side(after_move,1-p_turn)>0;
end $$;

-- Plays a saved game again from the start and says whether it was finished. A move of 999 takes the last one back.
create function private.replay_board_game(l private.puzzle_levels,p_moves jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare
 item jsonb; idx integer; moves integer[] := '{}'; cells integer[]; total integer;
 a integer; b integer; op integer; first_slot integer; second_slot integer; value integer; left_over integer;
 colour integer; from_n integer; to_n integer; heights integer[];
 pits integer[]; stores integer[]; turn integer := 0; turns integer := 0; finished boolean := false;
begin
 for item in select e.value from jsonb_array_elements(p_moves) with ordinality e(value,n) order by e.n loop
 if jsonb_typeof(item)<>'number' or item::text !~ '^[0-9]{1,3}$' then perform private.raise_error('VALIDATION_FAILED','Invalid move.'); end if;
 idx:=(item::text)::integer;
 if idx=999 then
 if l.game not in ('pour','lights','target') or cardinality(moves)=0 then perform private.raise_error('VALIDATION_FAILED','Nothing to undo.'); end if;
 moves:=moves[1:cardinality(moves)-1];
 else moves:=array_append(moves,idx); end if;
 end loop;
 select array_agg(c.v::integer order by c.n) into cells from jsonb_array_elements_text(l.cells) with ordinality c(v,n);
 total:=cardinality(cells);

 if l.game='lights' then
 foreach idx in array moves loop
 if idx>=total then perform private.raise_error('VALIDATION_FAILED','Invalid cell.'); end if;
 cells[idx+1]:=1-cells[idx+1];
 if idx>=l.width then cells[idx-l.width+1]:=1-cells[idx-l.width+1]; end if;
 if idx+l.width<total then cells[idx+l.width+1]:=1-cells[idx+l.width+1]; end if;
 if idx%l.width>0 then cells[idx]:=1-cells[idx]; end if;
 if idx%l.width<l.width-1 then cells[idx+2]:=1-cells[idx+2]; end if;
 end loop;
 return not (0=any(cells));

 elsif l.game='pour' then
 select array_agg((select count(*)::integer from generate_series(1,4) s where cells[t*4+s]>=0) order by t) into heights from generate_series(0,l.width-1) t;
 foreach idx in array moves loop
 a:=idx/16;b:=idx%16;
 if a=b or a>=l.width or b>=l.width then perform private.raise_error('VALIDATION_FAILED','Invalid tube.'); end if;
 from_n:=heights[a+1];to_n:=heights[b+1];
 if from_n=0 or to_n=4 then perform private.raise_error('VALIDATION_FAILED','Invalid pour.'); end if;
 colour:=cells[a*4+from_n];
 if to_n>0 and cells[b*4+to_n]<>colour then perform private.raise_error('VALIDATION_FAILED','The colours do not match.'); end if;
 while from_n>0 and to_n<4 and cells[a*4+from_n]=colour loop
 to_n:=to_n+1;cells[b*4+to_n]:=colour;cells[a*4+from_n]:=-1;from_n:=from_n-1;
 end loop;
 heights[a+1]:=from_n;heights[b+1]:=to_n;
 end loop;
 for t in 0..l.width-1 loop
 if (select count(distinct cells[t*4+s]) from generate_series(1,4) s)<>1 then return false; end if;
 end loop;
 return true;

 elsif l.game='target' then
 foreach idx in array moves loop
 op:=idx%4;second_slot:=(idx/4)%8;first_slot:=idx/32;
 if first_slot=second_slot or first_slot>=total or second_slot>=total then perform private.raise_error('VALIDATION_FAILED','Invalid numbers.'); end if;
 a:=cells[first_slot+1];b:=cells[second_slot+1];
 if a is null or b is null then perform private.raise_error('VALIDATION_FAILED','That number is already used.'); end if;
 value:=case op when 0 then a+b when 1 then a-b when 2 then a*b else case when a%b=0 then a/b else 0 end end;
 if value<1 or value>9999 then perform private.raise_error('VALIDATION_FAILED','Whole numbers above zero only.'); end if;
 cells[first_slot+1]:=null;cells[second_slot+1]:=value;
 end loop;
 select count(n),max(n) into left_over,value from unnest(cells) n;
 return left_over=1 and value=(l.extra->>'target')::integer;

 elsif l.game='words' then
 total:=jsonb_array_length(l.paths);
 if exists(select 1 from unnest(moves) m where m>=total) or (select count(distinct m) from unnest(moves) m)<>cardinality(moves) then
 perform private.raise_error('VALIDATION_FAILED','Invalid word.'); end if;
 return cardinality(moves)=total;

 elsif l.game='ayo' then
 pits:=cells;stores:=array[0,0];
 foreach idx in array moves loop
 if finished or idx>11 or not private.ayo_legal(pits,stores,turn,idx) then perform private.raise_error('VALIDATION_FAILED','Invalid Ayo move.'); end if;
 select s.pits,s.stores into pits,stores from private.ayo_sow(pits,stores,turn,idx) s;
 turn:=1-turn;turns:=turns+1;
 if greatest(stores[1],stores[2])*2>48 or turns>=300 then finished:=true;
 elsif not exists(select 1 from generate_series(turn*6,turn*6+5) p where private.ayo_legal(pits,stores,turn,p)) then
 stores:=array[stores[1]+private.ayo_side(pits,0),stores[2]+private.ayo_side(pits,1)];
 pits:=array_fill(0,array[12]);finished:=true;
 end if;
 end loop;
 return finished and stores[1]>stores[2];
 end if;
 perform private.raise_error('VALIDATION_FAILED','Unknown game.');
 return false;
end $$;
revoke all on function private.ayo_sow(integer[],integer[],integer,integer),private.ayo_side(integer[],integer),private.ayo_legal(integer[],integer[],integer,integer),private.replay_board_game(private.puzzle_levels,jsonb) from public,anon,authenticated;

create or replace function public.get_puzzle_library_v1() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); result jsonb;
begin
 select jsonb_build_object(
 'levels',coalesce((select jsonb_agg(jsonb_build_object('id',id,'game',game,'ordinal',ordinal,'version',version,'width',width,'cells',cells,'height',height,'paths',paths,'extra',extra) order by game,ordinal) from private.puzzle_levels where enabled),'[]'::jsonb),
 'runs',coalesce((select jsonb_agg(to_jsonb(r)-'user_id') from (
 select distinct on (r.level_id) r.* from private.puzzle_runs r where user_id=u order by r.level_id,updated_at desc,id
 ) r),'[]'::jsonb),
 'progress',coalesce((select jsonb_agg(to_jsonb(p)) from (select level_id,min(jsonb_array_length(moves)) as best_moves from private.puzzle_runs where user_id=u and completed group by level_id) p),'[]'::jsonb)) into result;
 return result;
end $$;

create or replace function public.save_puzzle_run_v1(p_id uuid,p_level_id text,p_moves jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 u uuid := private.require_user(); l private.puzzle_levels; prior private.puzzle_runs;
 removed integer[] := '{}'; matched integer[] := '{}'; opened integer := null;
 item jsonb; idx integer; current_idx integer; direction integer; dx integer; dy integer; x integer; y integer;
 route_seen integer[] := '{}'; total integer; done boolean; result private.puzzle_runs;
begin
 if p_id is null or p_level_id is null or p_moves is null or jsonb_typeof(p_moves)<>'array' then
 perform private.raise_error('VALIDATION_FAILED','Invalid puzzle save.'); end if;
 if jsonb_array_length(p_moves)>4096 or octet_length(p_moves::text)>24576 then
 perform private.raise_error('VALIDATION_FAILED','Move limit reached.'); end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,1709));
 select * into l from private.puzzle_levels where id=p_level_id and enabled;
 if not found then perform private.raise_error('NOT_FOUND','Puzzle unavailable.'); end if;
 select * into prior from private.puzzle_runs where id=p_id;
 if found then
 if prior.user_id<>u or prior.level_id<>p_level_id then perform private.raise_error('FORBIDDEN'); end if;
 if prior.moves=p_moves then return to_jsonb(prior)-'user_id'; end if;
 if prior.completed or jsonb_array_length(p_moves)<jsonb_array_length(prior.moves) or
 exists(select 1 from jsonb_array_elements(prior.moves) with ordinality a(v,n) where p_moves->(a.n::int-1)<>a.v) then
 perform private.raise_error('STALE_REVISION','This game was updated in another tab. Reload to continue.'); end if;
 else
 if (select count(*) from private.puzzle_runs where user_id=u and updated_at>now()-interval '1 minute')>=20 then
 perform private.raise_error('RATE_LIMITED','Please wait before starting another game.'); end if;
 end if;
 if l.game not in ('arrows','pairs') then
 done:=private.replay_board_game(l,p_moves);
 else
 total:=jsonb_array_length(l.cells);
 for item in select value from jsonb_array_elements(p_moves) loop
 if jsonb_typeof(item)<>'number' or item::text !~ '^[0-9]{1,3}$' then perform private.raise_error('VALIDATION_FAILED','Invalid move.'); end if;
 idx:=(item::text)::integer;
 if idx<0 or idx>=total then perform private.raise_error('VALIDATION_FAILED','Invalid cell.'); end if;
 if l.game='arrows' then
 if idx=any(removed) then perform private.raise_error('VALIDATION_FAILED','Arrow already removed.'); end if;
 if l.version>=3 then
 current_idx:=(l.paths->idx->>(jsonb_array_length(l.paths->idx)-1))::integer;
 direction:=(l.cells->>idx)::integer;
 dx:=case direction when 1 then 1 when 3 then -1 else 0 end;
 dy:=case direction when 0 then -1 when 2 then 1 else 0 end;
 x:=current_idx%l.width+dx;y:=current_idx/l.width+dy;
 while x>=0 and x<l.width and y>=0 and y<l.height loop
 if exists(select 1 from jsonb_array_elements(l.paths) with ordinality a(points,n),lateral jsonb_array_elements_text(a.points) p(point)
 where not ((a.n::integer-1)=any(removed)) and p.point::integer=y*l.width+x) then
 perform private.raise_error('VALIDATION_FAILED','Another arrow is blocking this path.'); end if;
 x:=x+dx;y:=y+dy;
 end loop;
 elsif l.version>=2 then
 current_idx:=idx;route_seen:=array[idx];
 loop
 direction:=(l.cells->>current_idx)::integer;
 if direction<0 or direction>3 then perform private.raise_error('VALIDATION_FAILED','Invalid arrow direction.'); end if;
 dx:=case direction when 1 then 1 when 3 then -1 else 0 end;
 dy:=case direction when 0 then -1 when 2 then 1 else 0 end;
 x:=current_idx%l.width+dx;y:=current_idx/l.width+dy;
 if x<0 or x>=l.width or y<0 or y>=total/l.width then exit; end if;
 current_idx:=y*l.width+x;
 if current_idx=any(route_seen) then perform private.raise_error('VALIDATION_FAILED','Arrow path loops.'); end if;
 if not (current_idx=any(removed)) then perform private.raise_error('VALIDATION_FAILED','Arrow blocked.'); end if;
 route_seen:=array_append(route_seen,current_idx);
 end loop;
 else
 direction:=(l.cells->>idx)::integer;
 if direction<0 or direction>3 then perform private.raise_error('VALIDATION_FAILED','Invalid arrow direction.'); end if;
 dx:=case direction when 1 then 1 when 3 then -1 else 0 end;
 dy:=case direction when 0 then -1 when 2 then 1 else 0 end;
 x:=idx%l.width+dx;y:=idx/l.width+dy;
 while x>=0 and x<l.width and y>=0 and y<total/l.width loop
 if not ((y*l.width+x)=any(removed)) then perform private.raise_error('VALIDATION_FAILED','Arrow blocked.'); end if;
 x:=x+dx;y:=y+dy;
 end loop;
 end if;
 removed:=array_append(removed,idx);
 else
 if idx=any(matched) or idx=opened then perform private.raise_error('VALIDATION_FAILED','Invalid card.'); end if;
 if opened is null then opened:=idx;
 else
 if l.cells->opened=l.cells->idx then matched:=array_append(array_append(matched,opened),idx); end if;
 opened:=null;
 end if;
 end if;
 end loop;
 done:=case when l.game='arrows' then cardinality(removed)=total else cardinality(matched)=total end;
 end if;
 insert into private.puzzle_runs(id,user_id,level_id,moves,completed) values(p_id,u,p_level_id,p_moves,done)
 on conflict(id) do update set moves=excluded.moves,completed=excluded.completed,updated_at=clock_timestamp()
 where puzzle_runs.user_id=u and puzzle_runs.level_id=p_level_id
 returning * into result;
 if not found then perform private.raise_error('FORBIDDEN'); end if;
 return to_jsonb(result)-'user_id';
end $$;

create or replace function private.reward_puzzle_completion() returns trigger
language plpgsql security definer set search_path='' as $$
declare l private.puzzle_levels; reward integer;
begin
 if not new.completed then return new; end if;
 select * into l from private.puzzle_levels where id=new.level_id;
 if l.game in ('arrows','pairs') then
 reward:=5+((case when l.game='pairs' then jsonb_array_length(l.cells)/2 else jsonb_array_length(l.cells) end)/10)*5;
 else reward:=5+5*least(3,(l.ordinal+3)/4); end if;
 perform private.award_points(new.user_id,'puzzle_complete','puzzle',new.id,'puzzle:'||l.game||':'||l.ordinal::text,reward);
 return new;
end $$;

