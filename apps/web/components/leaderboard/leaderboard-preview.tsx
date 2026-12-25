"use client";

import type { League, LeaderboardRow } from "@semms/api";
import { Group, Screen } from "@/components/ui/list";
import { LeaderboardList } from "./leaderboard-list";
import { LeagueJourney } from "./league-journey";

const rows: LeaderboardRow[] = [
  { rank: 1, user_id: "preview-1", display_name: "campus_scholar", avatar_path: null, xp_total: 1280, is_me: false, faculty_name: "Faculty of Science", level_label: "300 Level" },
  { rank: 2, user_id: "preview-2", display_name: "learning_with_ada", avatar_path: null, xp_total: 1050, is_me: false, faculty_name: "Faculty of Basic Medical Sciences", level_label: "200 Level" },
  { rank: 3, user_id: "preview-3", display_name: "senns_learner", avatar_path: null, xp_total: 1050, is_me: true, faculty_name: "Faculty of Science", level_label: "200 Level" },
  { rank: 4, user_id: "preview-4", display_name: "engineering_mind", avatar_path: null, xp_total: 1020, is_me: false, faculty_name: "Faculty of Engineering", level_label: "400 Level" },
  { rank: 5, user_id: "preview-5", display_name: "a_very_long_student_name", avatar_path: null, xp_total: 1020, is_me: false, faculty_name: "Faculty of Business and Social Sciences", level_label: "100 Level" },
  { rank: 6, user_id: "preview-6", display_name: "new_learner", avatar_path: null, xp_total: 1000, is_me: false },
];

export function LeaderboardPreview() {
  const scopeLabel = "Silver";
  const leagues: League[] = [{id:"bronze",name:"Bronze",min_xp:0},{id:"silver",name:"Silver",min_xp:1000},{id:"gold",name:"Gold",min_xp:3000},{id:"diamond",name:"Diamond",min_xp:7000},{id:"ruby",name:"Ruby",min_xp:15000}];

  return (
    <Screen narrow>
      <LeagueJourney board={{league_id:"silver", leagues, xp_total:1050}}/>
      <Group title={`${scopeLabel} league`}><LeaderboardList rows={rows} label={`${scopeLabel} leaderboard`} /></Group>
    </Screen>
  );
}
