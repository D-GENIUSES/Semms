import { Anchor, Apple, Banana, Bell, Bike, Bird, Bus, Cat, Cherry, Cloud, Crown, Dog, Drum, Feather, Fish, Flame, Flower2, Gem, Guitar, Heart, Key, Leaf, Moon, Plane, Rocket, Shell, Star, Sun, TreePalm, Trophy, Turtle, Umbrella, Zap, type LucideIcon } from "lucide-react";

const faces: [string, LucideIcon][] = [
  ["star", Star], ["fish", Fish], ["leaf", Leaf], ["sun", Sun], ["heart", Heart], ["drum", Drum], ["moon", Moon], ["key", Key], ["bus", Bus], ["bell", Bell], ["palm tree", TreePalm],
  ["cloud", Cloud], ["crown", Crown], ["bird", Bird], ["umbrella", Umbrella], ["flame", Flame], ["anchor", Anchor], ["cherries", Cherry], ["bicycle", Bike], ["shell", Shell], ["guitar", Guitar],
  ["flower", Flower2], ["rocket", Rocket], ["turtle", Turtle], ["trophy", Trophy], ["cat", Cat], ["plane", Plane], ["banana", Banana], ["gem", Gem], ["feather", Feather], ["dog", Dog], ["apple", Apple], ["lightning", Zap],
];
const tones = ["red", "blue", "green", "amber", "pink", "teal"];

export const cardName = (value: number) => faces[value]?.[0] ?? `number ${value + 1}`;

/** Every pair has its own picture. The colour repeats, so the picture is what matters. */
export function CardFace({ value }: { value: number }) {
  const Icon = faces[value]?.[1];
  return <span className="card-face" data-tone={tones[value % tones.length]} aria-hidden>{Icon ? <Icon strokeWidth={2} /> : value + 1}</span>;
}
