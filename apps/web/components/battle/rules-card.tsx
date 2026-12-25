import { COPY } from "@semms/core";

const rules = [
  { title: "Same questions", text: "Both players get the same 5–30 questions. Highest accuracy wins. Equal scores draw." },
  { title: "Timed answers", text: "Each question starts with reading time, then 5–15 seconds to answer." },
  { title: "Stay focused", text: "Keep the app in view and use a full window. Leaving, losing focus, or using a small window can trigger a flag." },
  { title: "Do not share answers", text: "Do not share your screen. Copying battle text is disabled, and your opponent cannot see your choices." },
  { title: "Three flags end the match", text: "Three fair-play flags forfeit the match. Stay focused until the result appears." },
  { title: "XP limits", text: COPY.battle.rewardsNote },
];

export function BattleRulesList() {
  return (
    <ul className="rule-list">
      {rules.map(({ title, text }) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}
    </ul>
  );
}
