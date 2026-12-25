"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Copy, DoorOpen, ListChecks, type LucideIcon, Plus, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, useSyncExternalStore, useState } from "react";
import { qk } from "@semms/api";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CenterStage, CourseTile, FooterBar, Group, IconLead, Row, RowValue, Screen, type Tone } from "@/components/ui/list";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { Failure } from "@/components/challenges/course-challenges";
import { classroomApi } from "@/lib/classroom-api";
import { getBrowserSupabase } from "@/lib/supabase/browser";

const api = () => classroomApi(getBrowserSupabase());
const subscribeOrigin = () => () => {};
const readOrigin = () => window.location.origin;

export function ClassroomView({ id }: { id: string }) {
  const queries = useQueryClient();
  const [message, setMessage] = useState("");
  const [membersOpen, setMembersOpen] = useState(false);
  const query = useQuery({ queryKey: qk.classroom(id), queryFn: () => api().detail(id), refetchInterval: 20_000 });
  const members = useInfiniteQuery({
    queryKey: qk.classroomMembers(id),
    queryFn: ({ pageParam }) => api().members(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((total, page) => total + page.items.length, 0);
      return loaded < lastPage.total ? loaded : undefined;
    },
    enabled: Boolean(query.data?.teacher && membersOpen),
    refetchInterval: membersOpen ? 20_000 : false,
  });
  const setOpen = useMutation({
    mutationFn: (open: boolean) => api().setJoinOpen(id, open),
    onSuccess: () => queries.invalidateQueries({ queryKey: qk.classroom(id) }),
  });
  const archive = useMutation({
    mutationFn: () => api().archive(id),
    onSuccess: async () => { await queries.invalidateQueries({ queryKey: qk.classrooms(false) }); await query.refetch(); },
  });
  const origin = useSyncExternalStore(subscribeOrigin, readOrigin, () => "");
  if (!query.data) return <Screen narrow><Failure error={query.error} retry={() => void query.refetch()} />{query.isPending ? <LoadingState label="Loading classroom…" /> : null}</Screen>;

  const detail = query.data;
  const classroom = detail.classroom;
  const isTeacher = detail.teacher;
  const archived = Boolean(classroom.archived_at);
  const inviteUrl = `${origin}/classrooms/join/${id}`;
  async function copyLink() {
    try { await navigator.clipboard.writeText(inviteUrl); setMessage("Invite link copied."); }
    catch { setMessage("Copy the invite link from the field above."); }
  }
  const quizHref = (quizId: string) => isTeacher
    ? `/lecturer/courses/${classroom.offering_id}/quizzes/${quizId}`
    : `/course-quizzes/${quizId}`;

  const activity = (item: { id: string; title: string; state: string; question_count: number; duration_minutes: number }, href: string, action: string, open: boolean, icon: LucideIcon, tone: Tone) => <Row key={item.id}
    href={open && !isTeacher ? undefined : href}
    lead={<IconLead icon={icon} tone={tone} />}
    title={item.title}
    sub={`${item.question_count} questions, ${item.duration_minutes} min`}
    trail={open && !isTeacher ? <Button asChild size="sm"><Link href={href}>{action}</Link></Button> : <RowValue strong><span className="capitalize">{isTeacher ? item.state : action}</span></RowValue>}
  />;

  return (
    <Screen narrow={!isTeacher}>
      <ScreenBar title={classroom.title} back={isTeacher ? "/lecturer/classrooms" : "/classrooms"} />
      <Group>
        <Row lead={<CourseTile code={classroom.course.code} />} title={isTeacher ? classroom.title : classroom.course.title} sub={`${classroom.course.code}, ${classroom.course.period}, ${classroom.course.semester}`} trail={<RowValue>{archived ? "Archived" : classroom.join_open ? "Open to join" : "Join closed"}</RowValue>} />
        <p className="group-note border-t border-line pt-4">For {classroom.programmes.join(", ")}</p>
      </Group>

      {isTeacher ? <>
        <Group title="Invite students" note={archived ? "This room is archived. Its activities and results are kept for you to review." : undefined}>
          {!archived ? <div className="group-body">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="min-w-0 flex-1"><span className="sr-only">Classroom invite link</span><Input readOnly value={inviteUrl} /></label>
              <Button onClick={() => void copyLink()}><Copy className="size-4" aria-hidden />Copy link</Button>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" size="sm" disabled={setOpen.isPending} onClick={() => setOpen.mutate(!classroom.join_open)}><DoorOpen className="size-4" aria-hidden />{classroom.join_open ? "Close joining" : "Reopen joining"}</Button>
              <Button variant="outline" size="sm" disabled={archive.isPending} onClick={() => {
                if (window.confirm("Archive this classroom? Students will lose access to its activities, while results remain available to you.")) archive.mutate();
              }}><Archive className="size-4" aria-hidden />Archive</Button>
            </div>
            {message ? <p role="status" className="text-ink-muted">{message}</p> : null}
            <Failure error={setOpen.error || archive.error} retry={() => { setOpen.reset(); archive.reset(); }} />
          </div> : null}
        </Group>
        <Group title={`Students (${classroom.member_count})`} action={<button type="button" aria-expanded={membersOpen} aria-controls="classroom-members" onClick={() => setMembersOpen(open => !open)}>{membersOpen ? "Hide" : "Show"}</button>}>
          {membersOpen ? <div id="classroom-members">
            <Failure error={members.error} retry={() => void members.refetch()} />
            {members.isPending ? <p role="status" className="group-note">Loading students…</p> : null}
            {members.data?.pages.flatMap(page => page.items).map(student => <Row key={student.user_id} title={student.name} sub={student.department} trail={<RowValue><time dateTime={student.joined_at}>{new Date(student.joined_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time></RowValue>} />)}
            {members.data && !members.data.pages.some(page => page.items.length) ? <p className="group-note">No students have joined yet.</p> : null}
            {members.hasNextPage ? <div className="group-body group-body-top"><Button size="sm" variant="outline" disabled={members.isFetchingNextPage} onClick={() => void members.fetchNextPage()}>{members.isFetchingNextPage ? "Loading…" : "Load more students"}</Button></div> : null}
          </div> : null}
        </Group>
      </> : null}

      <Group title="Quizzes" action={isTeacher && !archived ? <Link href={`/lecturer/classrooms/${id}/quizzes/new`}><Plus className="size-4" aria-hidden />Create quiz</Link> : null} note={detail.quizzes.length ? undefined : "No quizzes in this room yet."}>
        {detail.quizzes.map(quiz => activity(quiz, quizHref(quiz.id), quiz.state === "open" ? "Start" : "View", quiz.state === "open", ListChecks, "green"))}
      </Group>
      <Group title="Course challenges" action={isTeacher && !archived ? <Link href={`/lecturer/classrooms/${id}/challenges/new`}><Plus className="size-4" aria-hidden />Create challenge</Link> : null} note={detail.challenges.length ? undefined : "No course challenges in this room yet."}>
        {detail.challenges.map(challenge => activity(challenge, `/challenges/${challenge.id}`, challenge.state === "active" ? "Join" : "View", challenge.state === "active", Trophy, "amber"))}
      </Group>
      {isTeacher ? <p className="screen-note">Only people in this room can see its activities. They do not show in the course-wide lists.</p> : null}
    </Screen>
  );
}

export function StudentClassrooms() {
  const query = useQuery({ queryKey: qk.classrooms(false), queryFn: () => api().list(false), refetchOnWindowFocus: true });
  const rooms = query.data?.items.filter(item => item.member) ?? [];
  return <Screen narrow>
    <Failure error={query.error} retry={() => void query.refetch()} />
    {query.isPending ? <LoadingState variant="list" label="Loading classrooms…" /> : null}
    {query.isSuccess && !rooms.length ? <EmptyState title="No classrooms yet" description="Open an invite link from your lecturer to join one." /> : null}
    {rooms.length ? <Group title="My classrooms">{rooms.map(({ classroom }) => <Row key={classroom.id} href={`/classrooms/${classroom.id}`} lead={<CourseTile code={classroom.course.code} />} title={classroom.title} sub={`${classroom.course.title}, ${classroom.member_count} ${classroom.member_count === 1 ? "student" : "students"}`} />)}</Group> : null}
  </Screen>;
}

export function ClassroomInvite({ id }: { id: string }) {
  const queries = useQueryClient();
  const router = useRouter();
  const query = useQuery({ queryKey: qk.classroomInvite(id), queryFn: () => api().invite(id) });
  const join = useMutation({
    mutationFn: () => api().join(id),
    onSuccess: async () => {
      await queries.invalidateQueries({ queryKey: qk.classrooms(false) });
      await queries.invalidateQueries({ queryKey: qk.classroom(id) });
      router.push(`/classrooms/${id}`);
    },
  });
  if (!query.data) return <Screen narrow><Failure error={query.error} retry={() => void query.refetch()} />{query.isPending ? <LoadingState label="Loading classroom invite…" /> : null}</Screen>;
  const invite = query.data;
  const room = invite.classroom;
  const reason = room.archived_at ? "This classroom has been archived. Contact your lecturer if you need help with a past activity."
    : invite.is_member ? "You have already joined this classroom."
    : !invite.is_eligible ? "Your account does not have an active enrollment in an eligible programme for this classroom."
    : !room.join_open ? "The lecturer has closed this classroom to new members."
    : "";
  const canJoin = !reason;
  return <Screen narrow>
    <ScreenBar title="Join classroom" back="/classrooms" />
    <CenterStage>
      <span className="stage-icon" style={{ "--tone": "var(--color-tone-teal)", "--tone-ink": "var(--color-tone-teal-ink)" } as CSSProperties}><Users size={38} strokeWidth={1.8} aria-hidden /></span>
      <h2>{room.title}</h2>
      <p>{room.course.code}, {room.course.title}</p>
      <p>{room.course.period}, {room.course.semester}. For {room.programmes.join(", ")}.</p>
      {canJoin ? <p>Your lecturer will see your name and scores in this class.</p> : <p role="status">{reason}</p>}
      <Failure error={join.error} retry={() => join.reset()} />
    </CenterStage>
    <FooterBar>
      {canJoin ? <><Button asChild variant="outline"><Link href="/classrooms">Not now</Link></Button><Button loading={join.isPending} onClick={() => join.mutate()}>Join</Button></>
        : invite.is_member && !room.archived_at ? <Button asChild><Link href={`/classrooms/${id}`}>Open classroom</Link></Button>
        : <Button asChild variant="outline"><Link href="/classrooms">Back to classrooms</Link></Button>}
    </FooterBar>
  </Screen>;
}
