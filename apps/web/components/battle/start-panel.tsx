"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Search, UserRound, Users } from "lucide-react";
import type { FriendPerson, HomeSummary } from "@semms/api";
import { useBattleSetup, useCreateDirectBattle, useFriends, useJoinQueue, useSearchFriends } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { CourseTile, FooterBar, Group, IconLead, Row } from "@/components/ui/list";
import { OnlineAvatar } from "@/components/ui/online-avatar";
import { InlineError } from "@/components/ui/states";
import { BattleActionError } from "./action-error";
import { OpponentPickerOption, opponentBattleBusyLabel } from "./opponent-picker";

type EnrolledCourse = HomeSummary["enrolled_courses"][number];

function challengeFriend(people: FriendPerson[] | undefined, friendId: string | null | undefined) {
  if (!friendId || !people) return null;
  return people.find((person) => person.user_id === friendId && person.state === "accepted" && !person.battle_busy) ?? null;
}

export function BattleStartPanel({ initialOfferingId, initialFriendId, rules }: { courses: EnrolledCourse[]; initialOfferingId: string | null; initialFriendId?: string | null; rules?: ReactNode }) {
  const router = useRouter();
  const friends = useFriends();
  const preset = challengeFriend(friends.data?.people, initialFriendId);
  const [trackedFriendId, setTrackedFriendId] = useState<string | null>(preset ? initialFriendId ?? null : null);
  const [mode, setMode] = useState<"random" | "direct">(preset ? "direct" : "random");
  const [opponent, setOpponent] = useState<FriendPerson | null>(preset);
  if (initialFriendId && friends.isSuccess && trackedFriendId !== initialFriendId) {
    setTrackedFriendId(initialFriendId);
    const person = challengeFriend(friends.data?.people, initialFriendId);
    if (person) {
      setMode("direct");
      setOpponent(person);
    }
  }
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const normalizedInput = input.trim().replace(/^@/, "");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(normalizedInput), 250);
    return () => clearTimeout(timer);
  }, [normalizedInput]);
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [questionCount, setQuestionCount] = useState(10);
  const search = useSearchFriends(query);
  const setup = useBattleSetup();
  const shared = useBattleSetup(mode === "direct" ? opponent?.user_id : null);
  const direct = useCreateDirectBattle();
  const queue = useJoinQueue();
  const courses = setup.data?.courses ?? [];
  const fallback = courses.find(c => c.offering_id === initialOfferingId) ?? courses.find(c => c.available_questions >= 5) ?? courses[0];
  const selected = chosen === null ? fallback ? [fallback.offering_id] : [] : chosen.filter(id => courses.some(c => c.offering_id === id));
  const scope = selected.map(id => courses.find(c => c.offering_id === id)!);
  const count = mode === "random" ? 5 : questionCount;
  const available = scope.length > 0 && scope.every((c, index) => c.available_questions >= Math.floor(count / scope.length) + (index < count % scope.length ? 1 : 0));
  const compatible = mode === "random" || Boolean(opponent && shared.isSuccess && selected.every(id => shared.data.courses.some(c => c.offering_id === id)));
  const busy = direct.isPending || queue.isPending;
  const clearError = () => { direct.reset(); queue.reset(); };
  const supportsCount = (n: number) => scope.length > 0 && scope.every((c, index) => c.available_questions >= Math.floor(n / scope.length) + (index < n % scope.length ? 1 : 0));
  const toggle = (id: string) => { setChosen(mode === "random" ? [id] : selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]); clearError(); };
  const chooseOpponent = (person: FriendPerson) => {
    if (person.battle_busy) return;
    setOpponent(person);
    clearError();
  };
  const opponentBusy = opponent?.battle_busy ?? null;
  const ready =
    available
    && compatible
    && (mode !== "random" || scope.length === 1)
    && (mode !== "direct" || !opponentBusy);
  const searching = normalizedInput.length >= 3 && (normalizedInput !== query || search.isFetching);
  const candidates = normalizedInput.length >= 3
    ? normalizedInput === query ? search.data?.people ?? [] : []
    : normalizedInput.length === 0 ? friends.data?.people.filter(p => p.state === "accepted") ?? [] : [];
  const hint = setup.isPending
    ? "Loading available subjects..."
    : !scope.length
      ? "Select a course to continue."
      : !available
        ? "Choose another course or fewer questions."
        : mode === "direct" && opponentBusy
          ? `${opponentBattleBusyLabel(opponentBusy)}. Choose another opponent.`
          : mode === "direct" && !opponent
            ? "Choose an opponent to send your challenge."
            : shared.isPending
              ? "Checking shared courses..."
              : shared.isError
                ? "Shared courses could not be checked. Try again."
                : "Choose courses you both take, or a different opponent.";
  return <>
    <Group title="Who do you want to play?">
      <fieldset disabled={busy}>
        <legend className="sr-only">Match type</legend>
        {([
          { value: "random", label: "Anyone online", description: "Five questions with a classmate who is ready", icon: Users, tone: "teal" },
          { value: "direct", label: "Someone I choose", description: "Pick a friend or search a username", icon: UserRound, tone: "pink" },
        ] as const).map(({ value, label, description, icon, tone }) => (
          <label key={value} className="row check-row">
            <IconLead icon={icon} tone={tone} />
            <span className="row-copy"><span className="row-title">{label}</span><span className="row-sub">{description}</span></span>
            <input
              type="radio"
              className="check-box"
              name="battle-mode"
              value={value}
              checked={mode === value}
              onChange={() => {
                setMode(value);
                if (value === "random") setChosen(selected.slice(0, 1));
                clearError();
              }}
            />
          </label>
        ))}
      </fieldset>
    </Group>

    {mode === "direct" ? <Group title="Opponent">
      {!opponent ? <>
        <form
          className="group-body"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(input.trim().replace(/^@/, ""));
            setOpponent(null);
            clearError();
          }}
        >
          <div className="flex gap-2">
            <Input
              value={input}
              disabled={busy}
              onChange={(e) => {
                setInput(e.target.value);
                setOpponent(null);
                clearError();
              }}
              placeholder="Search a username"
              aria-label="Opponent’s username"
              aria-describedby="battle-search-hint"
              aria-controls="battle-opponent-results"
              autoComplete="off"
              minLength={3}
              maxLength={60}
              required
              type="search"
            />
            <Button type="submit" variant="outline" size="icon" aria-label="Search opponents" disabled={busy} loading={search.isFetching}>
              <Search aria-hidden />
            </Button>
          </div>
          <p id="battle-search-hint" className="sr-only">Type at least 3 letters.</p>
          <InlineError error={search.error ?? friends.error} />
        </form>
        <div id="battle-opponent-results" className="max-h-80 overflow-y-auto" role="group" aria-label="Choose opponent" aria-busy={searching}>
          {searching ? <p role="status" className="group-note">Finding opponents…</p> : null}
          {normalizedInput.length === 0 && friends.isSuccess && !candidates.length ? (
            <p className="group-note">Your friends show here. You can also search for any classmate by username.</p>
          ) : null}
          {candidates.map((person) => (
            <OpponentPickerOption
              key={person.user_id}
              person={person}
              selected={false}
              disabled={busy}
              onChoose={() => chooseOpponent(person)}
            />
          ))}
          {!searching && normalizedInput.length >= 3 && search.isSuccess && !candidates.length ? (
            <p role="status" className="group-note">No opponents found. Try another username.</p>
          ) : null}
        </div>
      </> : <div aria-live="polite">
        <Row
          highlight
          lead={<OnlineAvatar name={opponent.display_name} path={opponent.avatar_path} size={40} online={opponent.online} />}
          title={opponent.display_name}
          sub={opponent.online ? "Online now" : `@${opponent.username}`}
          trail={<button type="button" className="text-action" disabled={busy} onClick={() => {
            setOpponent(null);
            setInput("");
            setQuery("");
            clearError();
          }}>Change</button>}
        />
        {opponentBusy ? <p className="group-note pt-3" role="status">{opponentBattleBusyLabel(opponentBusy)}. Choose someone else to challenge.</p> : null}
        <InlineError error={shared.error} />
        {shared.isSuccess && !compatible ? (
          <p className="group-note pt-3">They do not take all the courses you picked. Change your courses or choose someone else.</p>
        ) : null}
      </div>}
    </Group> : null}

    <Group title={mode === "random" ? "Course" : "Courses"} action={mode === "direct" ? <span className="row-value">{selected.length} of 3</span> : undefined}>
      {setup.isPending ? <p role="status" className="group-note">Loading your courses…</p> : null}
      <InlineError error={setup.error} />
      {setup.isSuccess && !courses.length ? <p className="group-note">Your courses show here once battle questions are ready.</p> : null}
      <fieldset disabled={busy}>
        <legend className="sr-only">{mode === "random" ? "Choose one course" : "Choose up to 3 courses"}</legend>
        {courses.map((course) => (
          <label key={course.offering_id} className="row check-row">
            <CourseTile code={course.code} />
            <span className="row-copy"><span className="row-title">{course.title}</span><span className="row-sub">{course.available_questions} questions</span></span>
            <input
              type={mode === "random" ? "radio" : "checkbox"}
              className="check-box"
              name="battle-subject"
              checked={selected.includes(course.offering_id)}
              disabled={mode === "direct" && !selected.includes(course.offering_id) && selected.length >= 3}
              onChange={() => toggle(course.offering_id)}
            />
          </label>
        ))}
      </fieldset>
    </Group>

    {mode === "direct" ? <Group padded>
      <label className="grid gap-1.5 font-semibold">
        Number of questions
        <NativeSelect
          value={questionCount}
          disabled={busy}
          onChange={(e) => {
            setQuestionCount(Number(e.target.value));
            clearError();
          }}
        >
          {[5, 10, 15, 20, 25, 30].map((n) => (
            <option key={n} value={n} disabled={!supportsCount(n)}>
              {n} questions{supportsCount(n) ? "" : " (not enough yet)"}
            </option>
          ))}
        </NativeSelect>
      </label>
    </Group> : null}
    {rules}
    <BattleActionError error={direct.error ?? queue.error} />
    <FooterBar className="footer-stack">
      {!busy && !ready ? <p id="battle-ready-hint" role="status">{hint}</p> : null}
      <Button
        aria-describedby={!busy && !ready ? "battle-ready-hint" : undefined}
        disabled={busy || !ready}
        loading={busy}
        onClick={() => {
          if (mode === "random") {
            queue.mutate(
              { offeringId: selected[0]! },
              { onSuccess: (ack) => router.push(ack.battle_id ? `/battles/${ack.battle_id}` : "/battles/queue") },
            );
          } else if (opponent) {
            direct.mutate(
              { offeringId: selected[0]!, offeringIds: selected, questionCount, friendId: opponent.user_id },
              { onSuccess: (battle) => router.push(`/battles/${battle.battle_id}`) },
            );
          }
        }}
      >
        {mode === "random" ? "Find opponent" : "Send challenge"}
      </Button>
    </FooterBar>
  </>;
}
