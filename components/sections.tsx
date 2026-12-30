'use client';

import Image from 'next/image';
import { Fragment, useEffect, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crown,
  Goal,
  KeyRound,
  MessageCircleMore,
  Minus,
  Plus,
  Pencil,
  Send,
  Settings,
  Shirt,
  Trophy,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Registration } from '@/components/registration';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Heading, TeamCrest, TeamIdentity } from '@/components/shared';
import {
  LineupBuilder,
  LineupSummary,
  PlayerPhoto,
} from '@/components/lineup-builder';
import { PushToggle } from '@/components/push-notifications';
import { DiplomaButton } from '@/components/diploma';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  LEVANTE_TEAM,
  isCupMatch,
  matchdayLongLabel,
  matchdayShortLabel,
  levanteMatchReports,
  levanteMatches,
  levantePlayers,
  isRescheduledMatch,
  type LevanteMatch,
  type LevanteMatchReport,
  type LevantePlayer,
} from '@/lib/levante-data';
import {
  getLastLevanteMatch,
  getLevanteSeasonStats,
  getNextLevanteMatch,
  getRecentLevanteMatches,
  getUpcomingLevanteMatches,
} from '@/lib/levante-services';
import {
  getLeagueTeamById,
  getLeagueTeamByName,
  getLevanteStanding,
  realLeagueStandings,
  type LeagueStanding,
} from '@/lib/laliga-data';
import type { FootballDataPayload } from '@/lib/football-data-types';
import type { PredictionDraft } from '@/lib/prediction-types';
import { formations, type SavedLineup } from '@/lib/formations';
import { MAX_POINTS_PER_MATCH, predictionPoints } from '@/lib/scoring-rules';
import { communityFetch } from '@/lib/community-client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CommunityHeroCard, StandardHeroCard } from '@/components/community-hero';
import type { CommunityHero } from '@/lib/community-identity';
import type {
  CommunityPrediction,
  CommunityRankingEntry,
  CommunityUser,
  PlayerProfile,
  PlayerProfilePrediction,
} from '@/lib/community-types';
import {
  formatPredictionDeadline,
  getPredictionDeadline,
  isPredictionClosed,
} from '@/lib/prediction-deadline';

const longDate = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortDate = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
});
const formatDate = (date: string, short = false) =>
  (short ? shortDate : longDate)
    .format(new Date(`${date}T00:00:00Z`))
    .replace('.', '')
    .toUpperCase();
const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

function usePredictionCountdown(match: LevanteMatch | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const deadline = match ? getPredictionDeadline(match) : null;
  const remaining = deadline ? Math.max(0, deadline.getTime() - now) : null;
  if (remaining === null) return { closed: false, label: 'Horario de cierre pendiente' };
  const seconds = Math.floor(remaining / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return {
    closed: remaining === 0,
    label: days > 0
      ? `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`
      : `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`,
  };
}

export interface MvpOverride {
  matchday: number;
  playerId: string;
  reason: string;
}

export function resolveMvp(
  matchday: number,
  overrides: MvpOverride[] | null,
): { playerName: string; reason: string; player: LevantePlayer | null } | null {
  const override = overrides?.find((item) => item.matchday === matchday);
  if (override) {
    const player = levantePlayers.find((item) => item.id === override.playerId) ?? null;
    return {
      playerName: player?.displayName ?? override.playerId,
      reason: override.reason,
      player,
    };
  }
  const seed = levanteMatchReports[matchday]?.mvp;
  if (!seed) return null;
  return {
    playerName: seed.playerName,
    reason: seed.reason,
    player: levantePlayers.find((item) => item.displayName === seed.playerName) ?? null,
  };
}

function CompactMatch({ match }: { match: LevanteMatch }) {
  return (
    <div className="grid grid-cols-[2.25rem_1fr_auto] items-center gap-3 rounded-2xl bg-slate-50 p-3 text-sm">
      <span className="font-black text-slate-400">{matchdayShortLabel(match.matchday)}</span>
      <div className="min-w-0 space-y-1.5">
        <TeamIdentity teamName={match.homeTeam} size="md" shortOnMobile />
        <TeamIdentity teamName={match.awayTeam} size="md" shortOnMobile />
        <small className="block text-slate-400">
          {match.status === 'POSTPONED' ? 'Fecha por confirmar' : formatDate(match.date, true)}
          {isRescheduledMatch(match) && match.kickoffTime ? ` · ${match.kickoffTime} h` : ''}
        </small>
        {isRescheduledMatch(match) && match.originalDate && (
          <small className="block text-[11px] font-bold text-amber-700">Antes: {formatDate(match.originalDate, true)}</small>
        )}
      </div>
      {match.status === 'POSTPONED' || isRescheduledMatch(match) ? (
        <span className="whitespace-nowrap rounded-lg bg-amber-50 px-2 py-1 text-xs font-black text-amber-700">
          Aplazado
        </span>
      ) : (
        <strong className="whitespace-nowrap rounded-lg bg-white px-2 py-1 text-[#071527] shadow-sm">
          {match.status === 'FINISHED'
            ? `${match.homeScore}-${match.awayScore}`
            : ''}
        </strong>
      )}
    </div>
  );
}

function MvpCarousel({
  items,
}: {
  items: Array<{
    matchday: number;
    mvp: { playerName: string; reason: string };
    player: LevantePlayer | null;
  }>;
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [items.length]);
  useEffect(() => {
    if (index >= items.length) setIndex(0);
  }, [items.length, index]);
  if (items.length === 0) return null;
  const { matchday, mvp, player } = items[index];
  const goTo = (next: number) => setIndex((next + items.length) % items.length);
  return (
    <div className="relative">
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 pr-11">
        {player ? (
          <PlayerPhoto player={player} size="sm" />
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-100 text-[#153e72] ring-2 ring-white">
            <UserRound className="size-1/2" aria-label="Fotografía no disponible" />
          </span>
        )}
        <div className="min-w-0">
          <small className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
            {matchdayShortLabel(matchday)}
          </small>
          <strong className="block truncate text-sm text-[#071527]">
            {mvp.playerName}
          </strong>
        </div>
      </div>
      {items.length > 1 && (
        <>
          <button
            type="button"
            aria-label="MVP anterior"
            onClick={() => goTo(index - 1)}
            className="absolute left-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white text-[#153e72] shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="MVP siguiente"
            onClick={() => goTo(index + 1)}
            className="absolute right-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white text-[#153e72] shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100"
          >
            <ChevronRight className="size-4" />
          </button>
          <div className="mt-3 flex justify-center gap-1.5">
            {items.map((item, dotIndex) => (
              <button
                key={item.matchday}
                type="button"
                aria-label={`Ir al MVP de la jornada ${item.matchday}`}
                onClick={() => goTo(dotIndex)}
                className={`h-1.5 rounded-full transition-all ${dotIndex === index ? 'w-5 bg-[#a91d43]' : 'w-1.5 bg-slate-300'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function HomeSection({
  predict,
  hasPrediction,
  openRules,
  hero,
  footballData,
  mvpOverrides,
  user,
}: {
  predict: () => void;
  hasPrediction: boolean;
  openRules: () => void;
  user: CommunityUser | null;
  hero: CommunityHero | null;
  footballData: FootballDataPayload | null;
  mvpOverrides: MvpOverride[] | null;
}) {
  const matches = footballData?.matches.length
    ? footballData.matches
    : levanteMatches;
  const standings = footballData?.standings.length
    ? footballData.standings
    : realLeagueStandings;
  const next = getNextLevanteMatch(matches),
    last = getLastLevanteMatch(matches),
    stats = getLevanteSeasonStats(matches),
    standing =
      standings.find((item) => item.teamId === 'levante-ud') ??
      getLevanteStanding();
  const countdown = usePredictionCountdown(next);
  // MVP de todos los partidos jugados que lo tengan (del mas reciente al mas antiguo), no solo de los ultimos.
  const recentMvps = getRecentLevanteMatches(Number.MAX_SAFE_INTEGER, matches)
    .reverse()
    .map((match) => {
      const resolved = resolveMvp(match.matchday, mvpOverrides);
      return resolved
        ? {
            matchday: match.matchday,
            mvp: { playerName: resolved.playerName, reason: resolved.reason },
            player: resolved.player,
          }
        : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  return (
    <>
      {hero ? (
        <CommunityHeroCard hero={hero} onRules={openRules} />
      ) : (
        <StandardHeroCard onRules={openRules} />
      )}
      {next && (
        <section className="relative overflow-hidden rounded-[2rem] bg-[#071527] p-6 text-white shadow-2xl sm:p-9">
          <div className="absolute -right-12 -top-20 size-56 rounded-full bg-[#a91d43]/35 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-black uppercase tracking-widest text-sky-200">
                Próximo partido
              </span>
              <p className="mt-5 text-sm font-bold uppercase tracking-wider text-slate-400">
                {formatDate(next.date, true)} · {matchdayLongLabel(next.matchday)}
              </p>
              {isRescheduledMatch(next) && next.originalDate && (
                <p className="mt-1 text-xs font-black uppercase tracking-wider text-amber-300">
                  Partido aplazado · antes el {formatDate(next.originalDate, true)}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-2xl font-black sm:text-4xl">
                <TeamIdentity teamName={next.homeTeam} size="xl" bareCrest />
                <span className="text-[#d04a68]">vs</span>
                <TeamIdentity teamName={next.awayTeam} size="xl" bareCrest />
              </div>
            </div>
            <div className="min-w-64 rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/10">
              {countdown.closed ? (
                <>
                  <Button
                    disabled
                    className="h-11 w-full bg-[#b51f46] px-5 font-black text-white opacity-60"
                  >
                    {hasPrediction ? <><Pencil className="size-4" /> Modificar</> : 'Participa →'}
                  </Button>
                  <p className="mt-3 text-sm font-bold leading-6 text-slate-200">
                    Volverá a estar disponible para la siguiente jornada.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-black uppercase tracking-widest text-sky-200">
                    Cierre de predicciones en
                  </p>
                  <strong className="mt-2 block tabular-nums text-2xl font-black">
                    {countdown.label}
                  </strong>
                  <Button
                    onClick={predict}
                    className="mt-4 h-11 w-full bg-[#b51f46] px-5 font-black text-white"
                  >
                    {hasPrediction ? <><Pencil className="size-4" /> Modificar</> : 'Participa →'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </section>
      )}
      {user && next && !countdown.closed && (
        <div className="mt-6 empty:hidden"><PushToggle user={user} compact hideWhenOn /></div>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_.6fr]">
        <div className="flex flex-col gap-6">
          {last && (
            <Card className="border-0 bg-gradient-to-br from-[#153e72] to-[#071527] text-white ring-0">
              <CardContent>
                <p className="text-xs font-black uppercase tracking-widest text-sky-200">
                  Último partido · {matchdayShortLabel(last.matchday)}
                </p>
                <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <TeamIdentity teamName={last.homeTeam} size="md" stackOnMobile />
                  <strong className="text-2xl">
                    {last.homeScore}-{last.awayScore}
                  </strong>
                  <TeamIdentity teamName={last.awayTeam} size="md" reverse stackOnMobile />
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  {formatDate(last.date)}
                </p>
              </CardContent>
            </Card>
          )}
          <Card className="border-0 shadow-sm ring-slate-200">
            <CardContent>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <TeamCrest teamName={LEVANTE_TEAM} size="lg" />
                  <div>
                    <h3 className="font-black text-[#071527]">
                      Situación actual
                    </h3>
                    <p className="text-sm text-slate-500">
                      LaLiga · tras {stats.played} jornadas
                    </p>
                  </div>
                </div>
                {standing && (
                  <div className="text-right">
                    <strong className="block text-3xl font-black text-[#071527]">
                      {standing.position}.º
                    </strong>
                    <span className="text-xs font-black text-[#a91d43]">
                      {standing.points} PTS
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-5 grid grid-cols-4 gap-3 sm:grid-cols-7">
                {[
                  ['PJ', stats.played, 'Partidos jugados'],
                  ['G', stats.won, 'Partidos ganados'],
                  ['E', stats.drawn, 'Partidos empatados'],
                  ['P', stats.lost, 'Partidos perdidos'],
                  ['GF', stats.goalsFor, 'Goles a favor'],
                  ['GC', stats.goalsAgainst, 'Goles en contra'],
                  ['DG', stats.goalDifference, 'Diferencia de goles'],
                ].map(([label, value, description]) => (
                  <Tooltip key={label as string}>
                    <TooltipTrigger
                      render={
                        <div className="rounded-xl bg-slate-50 p-3 text-center" />
                      }
                    >
                      <small className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {label}
                      </small>
                      <strong className="mt-1 block text-xl">{value}</strong>
                    </TooltipTrigger>
                    <TooltipContent>{description}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="flex flex-1 flex-col border-0 shadow-sm ring-slate-200">
            <CardContent className="flex flex-1 flex-col">
              <h3 className="mb-4 font-black text-[#071527]">
                Últimos resultados
              </h3>
              <div className="space-y-2">
                {getRecentLevanteMatches(3, matches).map((match) => (
                  <CompactMatch key={match.id} match={match} />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card className="h-fit border-0 shadow-sm ring-slate-200">
            <CardHeader>
              <CardTitle className="font-black text-[#071527]">
                Próximos partidos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {getUpcomingLevanteMatches(5, matches).map((match) => (
                <CompactMatch key={match.id} match={match} />
              ))}
            </CardContent>
          </Card>
          {recentMvps.length > 0 && (
            <Card className="flex flex-1 flex-col border-0 shadow-sm ring-slate-200">
              <CardContent className="flex flex-1 flex-col">
                <h3 className="mb-4 font-black text-[#071527]">
                  MVP últimas jornadas
                </h3>
                <MvpCarousel items={recentMvps} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export function GameRulesSection() {
  return (
    <>
      <Heading
        eyebrow="Participa · Acierta · Suma"
        title="Cómo se juega"
        description="Haz tu predicción antes de cada partido y compite con toda la afición granota."
      />
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl font-black text-[#071527]">
            Predice, acierta y suma puntos
          </h2>
          <span className="w-fit rounded-full bg-rose-50 px-3 py-1.5 text-xs font-black text-[#a91d43]">
            {MAX_POINTS_PER_MATCH} puntos por jornada
          </span>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {[
            ['1', 'Haz tu predicción', 'Elige formación, XI, resultado, goleadores y MVP.'],
            ['2', 'Publica a tiempo', 'Las predicciones cierran 2 horas antes del partido.'],
            ['3', 'Sube en la clasificación', 'Tus puntos se acumulan jornada tras jornada.'],
          ].map(([number, title, description]) => (
            <div key={number} className="rounded-2xl bg-slate-50 p-5">
              <span className="grid size-9 place-items-center rounded-xl bg-sky-100 font-black text-[#153e72]">
                {number}
              </span>
              <h3 className="mt-3 font-black text-[#071527]">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-8 text-lg font-black text-[#071527]">Así se reparten los puntos</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {predictionPoints.map(([label, points]) => (
            <div key={label} className="rounded-2xl bg-[#071527] p-4 text-white">
              <strong className="block text-2xl font-black text-sky-200">+{points}</strong>
              <span className="mt-1 block text-xs leading-5 text-slate-300">{label}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

type CalendarFilter = 'RESULTADOS' | 'PRÓXIMOS' | 'CALENDARIO';
function CalendarMatch({
  match,
  mvpOverrides,
  officialReports,
}: {
  match: LevanteMatch;
  mvpOverrides: MvpOverride[] | null;
  officialReports: Record<number, LevanteMatchReport>;
}) {
  const [open, setOpen] = useState(false);
  // Primero los datos oficiales de la comunidad (los que mete la administracion); si no hay, los de ejemplo de las primeras jornadas.
  const report = officialReports[match.matchday] ?? levanteMatchReports[match.matchday];
  const mvp = resolveMvp(match.matchday, mvpOverrides);
  const scoringTeams = [match.homeTeam, match.awayTeam].filter((team) =>
    match.goals.some((goal) => goal.team === team),
  );
  return (
    <Card
      className={`border-0 py-0 shadow-sm ring-1 ${match.status === 'FINISHED' ? 'ring-slate-200' : match.status === 'POSTPONED' || isRescheduledMatch(match) ? 'ring-amber-200' : 'ring-sky-200/80'}`}
    >
      <CardContent className="px-3 py-4 sm:px-5">
        {isCupMatch(match) && (
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-800">
            <Trophy className="size-3" /> {matchdayLongLabel(match.matchday)}
          </span>
        )}
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4">
          <div className="text-center">
            <span className={`block text-sm font-black ${isCupMatch(match) ? 'text-amber-600' : 'text-[#a91d43]'}`}>
              {matchdayShortLabel(match.matchday)}
            </span>
            <small className="whitespace-nowrap text-[10px] font-bold text-slate-400">
              {formatDate(match.date, true)}
            </small>
          </div>
          <div className="grid min-w-0 grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
            <TeamIdentity teamName={match.homeTeam} size="md" shortOnMobile stackOnMobile />
            {match.status === 'FINISHED' ? (
              <span className="rounded-lg bg-[#071527] px-2 py-1.5 text-center text-xs font-black text-white">
                {match.homeScore} — {match.awayScore}
              </span>
            ) : match.status === 'POSTPONED' || isRescheduledMatch(match) ? (
              <span className="rounded-lg bg-amber-50 px-2 py-1.5 text-center text-xs font-black text-amber-700">
                Aplazado
              </span>
            ) : (
              <span className="rounded-lg bg-sky-50 px-2 py-1.5 text-center text-xs font-black text-[#153e72]">
                Programado
              </span>
            )}
            <TeamIdentity
              teamName={match.awayTeam}
              size="md"
              reverse
              shortOnMobile
              stackOnMobile
            />
          </div>
          {match.status === 'FINISHED' && (
            <button
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label={`Ver estadísticas: ${matchdayLongLabel(match.matchday)}`}
              className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <ChevronDown
                className={`size-4 transition ${open ? 'rotate-180' : ''}`}
              />
            </button>
          )}
        </div>
        {isRescheduledMatch(match) && match.originalDate && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-800">
            Aplazado: se juega el {formatDate(match.date)}{match.kickoffTime ? ` a las ${match.kickoffTime} h` : ''} (antes, el {formatDate(match.originalDate)}). Los pronósticos ya hechos se conservan.
          </p>
        )}
        {open && (
          <div className="mt-4 border-t border-slate-100 pt-4 text-sm">
            {report ? (
              <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
                <div className="space-y-4">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-wider text-[#a91d43]">
                      ⚽ Goleadores Levante
                    </p>
                    {report.levanteGoals.length === 0 ? (
                      <p className="mt-2 font-bold text-slate-600">Ninguno</p>
                    ) : (
                      <div className="mt-2 space-y-1 text-slate-700">
                        {report.levanteGoals.map((goal) => (
                          <p key={goal.playerName}>
                            <b>{goal.playerName}</b>{' '}
                            {goal.minutes.length > 1 ? '⚽⚽' : '⚽'}{' '}
                            {goal.minutes.filter((minute) => minute > 0).map((minute) => `${minute}'`).join(' y ')}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="rounded-2xl bg-[#071527] p-4 text-white">
                    <p className="text-xs font-black uppercase tracking-wider text-sky-200">
                      📐 Formación
                    </p>
                    <p className="mt-2 text-xl font-black">{report.formation}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="mb-3 text-xs font-black uppercase tracking-wider text-[#a91d43]">
                      📋 Alineación del Levante
                    </p>
                    <div className="space-y-2">
                      {[
                        ['POR', report.lineup.goalkeeper],
                        ['DEF', report.lineup.defenders],
                        ['MED', report.lineup.midfielders],
                        ['ATA', report.lineup.attackers],
                      ].map(([position, players]) => (
                        <p
                          key={position as string}
                          className="rounded-xl bg-slate-50 px-3 py-2 text-slate-600"
                        >
                          <b className="mr-2 text-[#153e72]">{position}:</b>
                          {(players as string[]).join(', ')}
                        </p>
                      ))}
                    </div>
                  </div>
                  {mvp && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
                      <p className="text-xs font-black uppercase tracking-wider text-amber-700">
                        ⭐ MVP Levante
                      </p>
                      <p className="mt-2 leading-6">
                        <b>{mvp.playerName}</b> — {mvp.reason}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {mvp && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
                    <p className="text-xs font-black uppercase tracking-wider text-amber-700">
                      ⭐ MVP Levante
                    </p>
                    <p className="mt-2 leading-6">
                      <b>{mvp.playerName}</b> — {mvp.reason}
                    </p>
                  </div>
                )}
                {match.goals.length === 0 ? (
                  <p className="text-slate-500">Sin goles.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {scoringTeams.map((team) => (
                      <div key={team}>
                        <p className="mb-2 text-xs font-black uppercase tracking-wider text-[#a91d43]">
                          {team}
                        </p>
                        {match.goals
                          .filter((goal) => goal.team === team)
                          .map((goal, index) => (
                            <p
                              key={`${goal.playerName}-${goal.minute}-${index}`}
                              className="py-0.5 text-slate-600"
                            >
                              {goal.playerName} <b>{goal.minute}&apos;</b>
                            </p>
                          ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Copa del Rey: los partidos del Levante UD en el torneo (jugados y por jugar), de ronda en ronda. Si gana, pasa; si pierde, queda eliminado.
// Equipo en el cuadro de Copa: en el movil el nombre va debajo del escudo para que no se corte.
function CupSide({ teamName }: { teamName: string }) {
  const team = getLeagueTeamByName(teamName);
  return (
    <span className="flex min-w-0 flex-col items-center gap-1 text-center sm:flex-row sm:gap-3 sm:text-left">
      <TeamCrest teamName={teamName} size="md" />
      <span className={`w-full min-w-0 truncate text-xs sm:text-sm ${teamName === LEVANTE_TEAM ? 'font-black text-[#a91d43]' : 'font-bold'}`}>
        <span className="hidden sm:inline">{team?.name ?? teamName}</span>
        <span className="sm:hidden">{team?.shortName ?? teamName}</span>
      </span>
    </span>
  );
}

function CupTable({ matches }: { matches: LevanteMatch[] }) {
  const cup = matches.filter((match) => isCupMatch(match)).sort((a, b) => a.matchday - b.matchday);
  if (cup.length === 0) return null;
  const outcome = (match: LevanteMatch) => {
    if (match.status !== 'FINISHED' || match.homeScore === null || match.awayScore === null) return null;
    const levanteIsHome = match.homeTeam === LEVANTE_TEAM;
    const own = levanteIsHome ? match.homeScore : match.awayScore;
    const other = levanteIsHome ? match.awayScore : match.homeScore;
    return own > other ? 'pasa' : own < other ? 'eliminado' : 'empate';
  };
  return (
    <Card className="mt-6 overflow-hidden border-0 shadow-sm ring-slate-200">
      <CardContent className="p-0">
        <div className="flex items-center gap-2 border-b bg-amber-50 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-amber-800">
          <Trophy className="size-3.5" /> Copa del Rey · Levante UD
        </div>
        <div className="divide-y">
          {cup.map((match) => {
            const result = outcome(match);
            const postponed = match.status === 'POSTPONED';
            // Columnas de ancho fijo: los escudos quedan a la misma distancia de la ronda en todas las filas.
            return (
              <div key={match.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_4rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2 px-3 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)_4rem_minmax(0,1fr)_7rem] sm:gap-x-4 sm:px-4">
                <div className="text-center">
                  <span className="block text-xs font-black text-amber-600">{matchdayLongLabel(match.matchday).replace('Copa del Rey · ', '')}</span>
                  <small className="whitespace-nowrap text-[10px] font-bold text-slate-400">{postponed ? 'Fecha por confirmar' : formatDate(match.date, true)}</small>
                </div>
                <CupSide teamName={match.homeTeam} />
                <span className={`w-full rounded-lg py-1.5 text-center text-xs font-black ${result ? 'bg-[#071527] text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {result ? `${match.homeScore} — ${match.awayScore}` : 'vs'}
                </span>
                <CupSide teamName={match.awayTeam} />
                <span className={`col-span-full justify-self-center rounded-full px-2.5 py-1 text-center text-[10px] sm:col-span-1 sm:w-full font-black uppercase tracking-wider ${result === 'pasa' ? 'bg-emerald-100 text-emerald-800' : result === 'eliminado' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-500'}`}>
                  {result === 'pasa' ? 'Pasa de ronda' : result === 'eliminado' ? 'Eliminado' : postponed ? 'Aplazado' : 'Pendiente'}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function StandingsTable({ standings }: { standings: ReadonlyArray<LeagueStanding> }) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm ring-slate-200">
      <CardContent className="p-0">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b bg-slate-50 px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <span>
            <i className="mr-1.5 inline-block size-2 rounded-full bg-sky-500" />
            Europa
          </span>
          <span>
            <i className="mr-1.5 inline-block size-2 rounded-full bg-slate-300" />
            Zona media
          </span>
          <span>
            <i className="mr-1.5 inline-block size-2 rounded-full bg-rose-500" />
            Descenso
          </span>
        </div>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="bg-white text-[10px] uppercase tracking-wider">
              <TableHead className="w-10 text-center">Pos</TableHead>
              <TableHead>Equipo</TableHead>
              <TableHead className="w-10 text-center">PJ</TableHead>
              <TableHead className="hidden w-10 text-center md:table-cell">
                PG
              </TableHead>
              <TableHead className="hidden w-10 text-center md:table-cell">
                PE
              </TableHead>
              <TableHead className="hidden w-10 text-center md:table-cell">
                PP
              </TableHead>
              <TableHead className="hidden w-10 text-center lg:table-cell">
                GF
              </TableHead>
              <TableHead className="hidden w-10 text-center lg:table-cell">
                GC
              </TableHead>
              <TableHead className="w-11 text-center">DG</TableHead>
              <TableHead className="w-11 text-center">PTS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {standings.map((standing) => {
              const team = getLeagueTeamById(standing.teamId);
              const levante = standing.teamId === 'levante-ud';
              const relegation =
                standing.position >= 18 && standing.position <= 20;
              const zone =
                standing.position <= 6
                  ? 'border-l-sky-500'
                  : relegation
                    ? 'border-l-rose-500'
                    : 'border-l-slate-200';
              return (
                <TableRow
                  key={standing.teamId}
                  data-zone={relegation ? 'descenso' : undefined}
                  style={
                    relegation
                      ? { borderLeftColor: '#f43f5e', borderLeftWidth: '4px' }
                      : undefined
                  }
                  className={`border-l-4 ${zone} ${relegation ? 'bg-rose-50/70 hover:bg-rose-100/70' : ''} ${levante ? 'bg-gradient-to-r from-[#153e72]/10 to-[#a91d43]/10 font-black hover:bg-[#a91d43]/10' : ''}`}
                >
                  <TableCell className="text-center font-black">
                    {standing.position}
                  </TableCell>
                  <TableCell>
                    {team && (
                      <TeamIdentity
                        teamName={team.name}
                        size="md"
                        shortOnMobile
                      />
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {standing.played}
                  </TableCell>
                  <TableCell className="hidden text-center md:table-cell">
                    {standing.won}
                  </TableCell>
                  <TableCell className="hidden text-center md:table-cell">
                    {standing.drawn}
                  </TableCell>
                  <TableCell className="hidden text-center md:table-cell">
                    {standing.lost}
                  </TableCell>
                  <TableCell className="hidden text-center lg:table-cell">
                    {standing.goalsFor}
                  </TableCell>
                  <TableCell className="hidden text-center lg:table-cell">
                    {standing.goalsAgainst}
                  </TableCell>
                  <TableCell className="text-center">
                    {signed(standing.goalDifference)}
                  </TableCell>
                  <TableCell className="text-center font-black">
                    {standing.points}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function MatchdaySection({
  footballData,
  mvpOverrides,
  officialReports,
}: {
  footballData: FootballDataPayload | null;
  mvpOverrides: MvpOverride[] | null;
  officialReports: Record<number, LevanteMatchReport>;
}) {
  const [view, setView] = useState<'PARTIDOS' | 'CLASIFICACIÓN'>('PARTIDOS');
  const [filter, setFilter] = useState<CalendarFilter>('CALENDARIO');
  const matches = footballData?.matches.length
    ? footballData.matches
    : levanteMatches;
  const standings = footballData?.standings.length
    ? footballData.standings
    : realLeagueStandings;
  const currentMatchday = getNextLevanteMatch(matches)?.matchday
    ?? Math.max(0, ...matches.filter((match) => match.status === 'FINISHED').map((match) => match.matchday));
  // Orden cronologico: asi el partido aplazado y la Copa del Rey quedan en su fecha real.
  const visible = [...matches]
    .sort((a, b) => a.date.localeCompare(b.date) || a.matchday - b.matchday)
    .filter(
      (match) =>
        filter === 'CALENDARIO' ||
        (filter === 'RESULTADOS'
          ? match.status === 'FINISHED'
          : match.status !== 'FINISHED'),
    );
  return (
    <>
      <Heading
        eyebrow="LaLiga · Temporada 2026/2027"
        title="La jornada"
        description="Partidos y clasificación actual de LaLiga, siempre en clave granota."
        action={
          <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-xs font-black text-slate-500">
            <CalendarDays className="size-4" />
            {matchdayLongLabel(currentMatchday)}
          </span>
        }
      />
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-200/70 p-1">
        {(['PARTIDOS', 'CLASIFICACIÓN'] as const).map((option) => (
          <button
            key={option}
            onClick={() => setView(option)}
            className={`rounded-xl px-4 py-3 text-xs font-black transition ${view === option ? 'bg-white text-[#071527] shadow-sm' : 'text-slate-500'}`}
          >
            {option}
          </button>
        ))}
      </div>
      {view === 'PARTIDOS' ? (
        <>
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            {(['RESULTADOS', 'PRÓXIMOS', 'CALENDARIO'] as const).map(
              (option) => (
                <button
                  key={option}
                  onClick={() => setFilter(option)}
                  className={`rounded-full px-4 py-2 text-xs font-black transition ${filter === option ? 'bg-[#071527] text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}
                >
                  {option}
                </button>
              ),
            )}
          </div>
          <div className="space-y-3">
            {visible.map((match) => (
              <CalendarMatch key={match.id} match={match} mvpOverrides={mvpOverrides} officialReports={officialReports} />
            ))}
          </div>
        </>
      ) : (
        <>
          <StandingsTable standings={standings} />
          <CupTable matches={matches} />
        </>
      )}
    </>
  );
}

function Score({
  team,
  value,
  set,
}: {
  team: string;
  value: number;
  set: (n: number) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <TeamCrest teamName={team} size="lg" />
      <b>{team}</b>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label={`Restar gol a ${team}`}
          onClick={() => set(Math.max(0, value - 1))}
        >
          <Minus />
        </Button>
        <strong className="w-10 text-center text-4xl">{value}</strong>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Sumar gol a ${team}`}
          onClick={() => set(value + 1)}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function SelectedPlayer({ playerId }: { playerId: string }) {
  const player = levantePlayers.find((item) => item.id === playerId);
  if (!player) return null;
  return (
    <span className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 p-2">
      <PlayerPhoto player={player} size="sm" />
      <strong className="min-w-0 truncate text-sm text-[#071527]">
        {player.displayName}
      </strong>
    </span>
  );
}

function CommunityAvatar({ nickname, avatarUrl, size = 'md' }: { nickname: string; avatarUrl?: string | null; size?: 'md' | 'lg' }) {
  return (
    <span className={`${size === 'lg' ? 'size-24 text-2xl' : 'size-11 text-sm'} grid shrink-0 place-items-center overflow-hidden rounded-full bg-rose-100 font-black text-[#a91d43]`}>
      {avatarUrl ? <Image unoptimized src={avatarUrl} width={96} height={96} alt={`Foto de @${nickname}`} className="h-full w-full object-cover" /> : nickname.slice(0, 2).toUpperCase()}
    </span>
  );
}

function PredictionPointsCard() {
  return (
    <Card
      aria-label="Puntuación de la predicción"
      className="mb-6 overflow-hidden border-0 bg-[#071527] text-white ring-0"
    >
      <CardContent>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.18em] text-sky-200">
              ¿Cuántos puntos puedes conseguir?
            </p>
            <h2 className="mt-1 text-xl font-black">{MAX_POINTS_PER_MATCH} puntos en juego</h2>
          </div>
          <span className="shrink-0 rounded-full bg-[#a91d43] px-3 py-1.5 text-xs font-black">
            Máximo {MAX_POINTS_PER_MATCH}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {predictionPoints.map(([label, points], index) => (
            <div
              key={label}
              className={`rounded-xl bg-white/10 p-3 ${index === predictionPoints.length - 1 ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <strong className="block text-xl font-black text-white">
                +{points}
              </strong>
              <span className="mt-1 block text-xs leading-4 text-slate-300">
                {label}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          Cada acierto suma por separado hasta alcanzar un total máximo de {MAX_POINTS_PER_MATCH}
          puntos.
        </p>
      </CardContent>
    </Card>
  );
}

export function PredictSection({
  user,
  onRegistered,
}: {
  user: CommunityUser | null;
  onRegistered: (user: CommunityUser) => void;
}) {
  const next = getNextLevanteMatch();
  const [home, setHome] = useState(0),
    [away, setAway] = useState(0),
    [published, setPublished] = useState(false),
    [publishing, setPublishing] = useState(false),
    [registrationOpen, setRegistrationOpen] = useState(false),
    [publishError, setPublishError] = useState(''),
    [editingLineup, setEditingLineup] = useState(false),
    [playerPicker, setPlayerPicker] = useState<'SCORERS' | 'MVP' | null>(null);
  const [prediction, setPrediction] = useState<PredictionDraft | null>(null);
  if (!next)
    return (
      <Heading
        eyebrow="Tu previa"
        title="Sin partido programado"
        description="Todavía no hay un próximo partido disponible."
      />
    );
  const saveLineup = (lineup: SavedLineup) => {
    setPrediction((current) => ({
      matchId: next.id,
      predictedScore: current?.predictedScore ?? null,
      lineup,
      scorers: current?.scorers ?? [],
      mvp: current?.mvp ?? null,
    }));
    setEditingLineup(false);
  };
  const toggleScorer = (playerId: string) => {
    setPrediction((current) => {
      if (!current) return current;
      const selected = current.scorers.includes(playerId);
      return {
        ...current,
        scorers: selected
          ? current.scorers.filter((id) => id !== playerId)
          : [...current.scorers, playerId],
      };
    });
  };
  const selectMvp = (playerId: string) => {
    setPrediction((current) =>
      current ? { ...current, mvp: playerId } : current,
    );
    setPlayerPicker(null);
  };
  if (editingLineup)
    return (
      <>
        <Heading
          eyebrow={`Predice · ${matchdayLongLabel(next.matchday)}`}
          title="Crea tu XI"
          description="Elige la formación, toca cada posición y selecciona el titular que esperas para el próximo partido."
        />
        <LineupBuilder
          initialLineup={prediction?.lineup ?? null}
          onCancel={() => setEditingLineup(false)}
          onSave={saveLineup}
        />
      </>
    );
  const closed = isPredictionClosed(next);
  const publishPrediction = async (registered = Boolean(user)) => {
    if (!registered) {
      setRegistrationOpen(true);
      return;
    }
    setPublishing(true);
    setPublishError('');
    const response = await communityFetch('/api/predictions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        matchId: next.id,
        predictedScore: { home, away },
        lineup: prediction?.lineup ?? null,
        scorers: prediction?.scorers ?? [],
        mvp: prediction?.mvp ?? null,
      } satisfies PredictionDraft),
    });
    const result = (await response.json()) as { error?: string };
    setPublishing(false);
    if (!response.ok)
      return setPublishError(result.error ?? 'No se pudo publicar la previa.');
    setPublished(true);
  };
  const finishRegistration = async (registeredUser: CommunityUser) => {
    onRegistered(registeredUser);
    setRegistrationOpen(false);
    await publishPrediction(true);
  };
  return (
    <>
      <Registration
        open={registrationOpen}
        onOpenChange={setRegistrationOpen}
        onRegistered={finishRegistration}
      />
      <Heading
        eyebrow={`${matchdayLongLabel(next.matchday)} · ${formatDate(next.date)}`}
        title="¿Cómo quedamos?"
        description="Mójate antes del pitido inicial y prepara tu once para el próximo partido."
      />
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <Clock3 className="mt-0.5 size-5 shrink-0 text-amber-600" />
        <div>
          <strong className="block font-black">
            Las predicciones cierran 2 horas antes del partido
          </strong>
          <p className="mt-1 text-sm">
            Para esta jornada, el cierre es el {formatPredictionDeadline(next)}.
          </p>
        </div>
      </div>
      <div className="mb-6 empty:hidden"><PushToggle user={user} compact /></div>
      <PredictionPointsCard />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-6">
          <Card className="border-0 shadow-lg ring-slate-200">
            <CardHeader>
              <CardTitle className="text-center font-black">
                {next.homeTeam} — {next.awayTeam}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-[1fr_auto_1fr] items-center">
              <Score team={next.homeTeam} value={home} set={setHome} />
              <b className="text-slate-300">:</b>
              <Score team={next.awayTeam} value={away} set={setAway} />
            </CardContent>
          </Card>
          <Button
            onClick={() => void publishPrediction()}
            disabled={closed || publishing}
            className="h-12 w-full bg-[#a91d43] font-black text-white"
          >
            <Send />
            {closed
              ? 'Predicciones cerradas'
              : publishing
                ? 'Publicando…'
                : published
                  ? '¡Previa publicada!'
                  : 'Publicar mi previa'}
          </Button>
          {publishError && (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-[#a91d43]"
            >
              {publishError}
            </p>
          )}
        </div>
        <div className="space-y-4">
          {prediction?.lineup?.players.length === 11 ? (
            <>
              <LineupSummary
                lineup={prediction.lineup}
                onEdit={() => setEditingLineup(true)}
              />
              <Card className="border-0 shadow-sm ring-slate-200">
                <CardContent>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 font-black text-[#071527]">
                        <Goal className="size-4 text-[#a91d43]" /> Goleadores
                        previstos
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Puedes elegir más de uno.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setPlayerPicker('SCORERS')}
                    >
                      {prediction.scorers.length ? 'Editar' : 'Elegir'}
                    </Button>
                  </div>
                  {prediction.scorers.length > 0 && (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {prediction.scorers.map((playerId) => (
                        <SelectedPlayer key={playerId} playerId={playerId} />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm ring-slate-200">
                <CardContent>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 font-black text-[#071527]">
                        <Award className="size-4 text-amber-500" /> MVP del
                        partido
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Selecciona un único jugador.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setPlayerPicker('MVP')}
                    >
                      {prediction.mvp ? 'Cambiar' : 'Elegir'}
                    </Button>
                  </div>
                  {prediction.mvp && (
                    <div className="mt-4">
                      <SelectedPlayer playerId={prediction.mvp} />
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : (
            <button
              onClick={() => setEditingLineup(true)}
              className="flex min-h-24 w-full items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 transition hover:ring-[#a91d43]/30"
            >
              <span className="grid size-12 place-items-center rounded-xl bg-sky-100 text-[#153e72]">
                <Shirt className="size-5" />
              </span>
              <span>
                <strong className="block font-black text-[#071527]">
                  Crear mi XI
                </strong>
                <span className="mt-1 block text-sm text-slate-500">
                  Selecciona tu sistema y crea el once ideal
                </span>
              </span>
              <span className="ml-auto text-xl">›</span>
            </button>
          )}
        </div>
      </div>
      <Drawer
        open={playerPicker !== null}
        onOpenChange={(open) => {
          if (!open) setPlayerPicker(null);
        }}
        showSwipeHandle
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="text-lg font-black">
              {playerPicker === 'SCORERS'
                ? 'Goleadores previstos'
                : 'MVP del partido'}
            </DrawerTitle>
            <DrawerDescription>
              {playerPicker === 'SCORERS'
                ? 'Selecciona uno o varios jugadores del Levante UD.'
                : 'Elige un único jugador del Levante UD.'}
            </DrawerDescription>
          </DrawerHeader>
          <div className="grid max-h-[58dvh] gap-2 overflow-y-auto px-4 pb-3 sm:grid-cols-2 lg:grid-cols-3">
            {levantePlayers.map((player) => {
              const selected =
                playerPicker === 'SCORERS'
                  ? prediction?.scorers.includes(player.id)
                  : prediction?.mvp === player.id;
              return (
                <button
                  key={player.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    playerPicker === 'SCORERS'
                      ? toggleScorer(player.id)
                      : selectMvp(player.id)
                  }
                  className={`flex min-h-18 items-center gap-3 rounded-2xl border p-3 text-left transition ${selected ? 'border-[#a91d43] bg-rose-50 ring-1 ring-[#a91d43]/30' : 'border-slate-200 bg-white hover:border-[#a91d43]/40'}`}
                >
                  <PlayerPhoto player={player} size="sm" />
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-[#071527]">
                      {player.displayName}
                    </strong>
                    <small className="text-slate-500">
                      {player.number === null
                        ? 'Sin dorsal'
                        : `Dorsal ${player.number}`}
                    </small>
                  </span>
                  {selected && (
                    <CheckCircle2 className="size-5 shrink-0 text-[#a91d43]" />
                  )}
                </button>
              );
            })}
          </div>
          {playerPicker === 'SCORERS' && (
            <div className="border-t border-slate-200 p-4">
              <Button
                className="h-11 w-full bg-[#a91d43] font-black text-white"
                onClick={() => setPlayerPicker(null)}
              >
                Listo · {prediction?.scorers.length ?? 0} seleccionados
              </Button>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}

export function StandsSection({
  user,
  onEdit,
}: {
  user: CommunityUser | null;
  onEdit: (prediction: PredictionDraft) => void;
}) {
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<CommunityPrediction[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void communityFetch('/api/predictions')
      .then(
        async (response) =>
          (await response.json()) as { predictions?: CommunityPrediction[] },
      )
      .then((result) => setPredictions(result.predictions ?? []))
      .catch(() => setPredictions([]))
      .finally(() => setLoading(false));
  }, []);
  const playerName = (id: string | null) =>
    id
      ? (levantePlayers.find((player) => player.id === id)?.displayName ?? id)
      : 'Sin elegir';
  return (
    <>
      <Heading
        eyebrow="La comunidad"
        title="La Grada"
        description="Predicciones reales publicadas por la afición para el próximo partido."
      />
      {!loading && predictions.length === 0 && (
        <Card className="border-0 shadow-sm ring-slate-200">
          <CardContent className="py-12 text-center">
            <MessageCircleMore className="mx-auto size-10 text-slate-300" />
            <h2 className="mt-4 text-xl font-black text-[#071527]">
              La grada está esperando su primera previa
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Cuando un usuario publique una predicción, aparecerá aquí.
            </p>
          </CardContent>
        </Card>
      )}
      {loading && (
        <p className="text-center text-sm font-bold text-slate-400">
          Cargando predicciones…
        </p>
      )}
      <PlayerProfileDialog userId={profileUserId} onClose={() => setProfileUserId(null)} />
      <div className="grid gap-4 sm:grid-cols-2">
        {predictions.map((prediction) => (
          <Card
            key={prediction.id}
            className="border-0 shadow-sm ring-slate-200"
          >
            <CardContent>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CommunityAvatar nickname={prediction.user.nickname} avatarUrl={prediction.user.avatarUrl} />
                  <div>
                    <button
                      type="button"
                      onClick={() => setProfileUserId(prediction.user.id)}
                      title={`Ver el perfil de @${prediction.user.nickname}`}
                      className="block text-left font-bold underline-offset-2 hover:text-[#a91d43] hover:underline"
                    >
                      @{prediction.user.nickname}
                    </button>
                    <small className="text-slate-400">Afición granota</small>
                  </div>
                </div>
                {user?.id === prediction.user.id && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-full"
                    aria-label="Editar mi pronóstico"
                    title="Editar mi pronóstico"
                    onClick={() => onEdit({
                      matchId: prediction.matchId,
                      predictedScore: { home: prediction.homeScore, away: prediction.awayScore },
                      lineup: prediction.lineup,
                      scorers: prediction.scorers,
                      mvp: prediction.mvp,
                    })}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                )}
              </div>
              <div className="my-5 rounded-2xl bg-[#071527] py-4 text-center text-3xl font-black text-white">
                {prediction.homeScore} — {prediction.awayScore}
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3">
                  <small className="flex gap-1 font-black uppercase text-slate-400">
                    <Goal className="size-3" />
                    Goleadores
                  </small>
                  <b>
                    {prediction.scorers.length
                      ? prediction.scorers.map(playerName).join(', ')
                      : 'Sin elegir'}
                  </b>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <small className="flex gap-1 font-black uppercase text-slate-400">
                    <Award className="size-3" />
                    MVP
                  </small>
                  <b>{playerName(prediction.mvp)}</b>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

// Perfil publico de otro usuario: posicion, puntos y sus predicciones (la del partido abierto se revela al cerrar el plazo).
function PlayerPredictionCard({ prediction, user }: { prediction: PlayerProfilePrediction; user: PlayerProfile['user'] }) {
  const [open, setOpen] = useState(false);
  const match = levanteMatches.find((item) => item.id === prediction.matchId);
  const labels: Array<[string, number]> = prediction.scored
    ? [
        ['Formación', prediction.scored.breakdown.formation],
        ['XI', prediction.scored.breakdown.lineup],
        ['Resultado', prediction.scored.breakdown.result],
        ['Goleadores', prediction.scored.breakdown.scorers],
        ['MVP', prediction.scored.breakdown.mvp],
      ]
    : [];
  return (
    <Card className="border-0 shadow-sm ring-1 ring-slate-200">
      <CardContent>
        <div className="flex items-start justify-between gap-3">
          <div>
            <small className="font-black uppercase tracking-wider text-[#a91d43]">
              {match ? matchdayLongLabel(match.matchday) : 'Predicción'}
            </small>
            <p className="mt-1 font-bold text-[#071527]">{match ? `${match.homeTeam} — ${match.awayTeam}` : prediction.matchId}</p>
          </div>
          {prediction.scored && (
            <span className="shrink-0 rounded-full bg-[#071527] px-3 py-1 text-sm font-black text-white">{prediction.scored.points} pts</span>
          )}
        </div>
        {prediction.hidden ? (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-3 text-sm font-bold text-amber-800">
            🔒 Se verá cuando cierre el plazo de este partido.
          </p>
        ) : (
          <>
            <strong className="mt-3 block rounded-2xl bg-slate-50 py-2 text-center text-2xl text-[#071527]">
              {prediction.homeScore} — {prediction.awayScore}
            </strong>
            {prediction.scored && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {labels.map(([label, points]) => (
                  <span
                    key={label}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-black ${points > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}
                  >
                    {label} {points > 0 ? `+${points}` : '0'}
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border border-[#153e72]/20 bg-sky-50 px-3 py-1.5 text-xs font-black text-[#153e72] hover:bg-sky-100"
            >
              {open ? 'Ocultar predicción completa' : 'Ver predicción completa'}
              <ChevronDown className={`size-4 transition ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <PredictionDetail
                match={match}
                prediction={{
                  id: prediction.id,
                  matchId: prediction.matchId,
                  homeScore: prediction.homeScore ?? 0,
                  awayScore: prediction.awayScore ?? 0,
                  lineup: prediction.lineup,
                  scorers: prediction.scorers,
                  mvp: prediction.mvp,
                  publishedAt: prediction.publishedAt,
                  user,
                }}
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PlayerProfileDialog({ userId, onClose }: { userId: string | null; onClose: () => void }) {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setProfile(null);
    setError('');
    if (!userId) return;
    let cancelled = false;
    void communityFetch(`/api/player?id=${encodeURIComponent(userId)}`)
      .then(async (response) => {
        const result = (await response.json()) as { profile?: PlayerProfile; error?: string };
        if (!response.ok || !result.profile) throw new Error(result.error ?? 'No se pudo cargar el perfil.');
        if (!cancelled) setProfile(result.profile);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'No se pudo cargar el perfil.');
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);
  return (
    <Dialog open={userId !== null} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-xl font-black text-[#071527]">
            {profile && <CommunityAvatar nickname={profile.user.nickname} avatarUrl={profile.user.avatarUrl} size="lg" />}
            {profile ? `@${profile.user.nickname}${profile.isSelf ? ' (tú)' : ''}` : 'Perfil'}
          </DialogTitle>
          <DialogDescription>
            {profile
              ? profile.position
                ? `${profile.position}.º de ${profile.rankedUsers} en la clasificación · ${profile.points} pts`
                : 'Todavía no tiene puntos en la clasificación.'
              : error || 'Cargando perfil…'}
          </DialogDescription>
        </DialogHeader>
        {profile && (
          <div className="space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-500">
              Predicciones ({profile.predictions.length})
            </h3>
            {profile.predictions.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">Aún no ha publicado ninguna predicción.</p>
            ) : (
              profile.predictions.map((prediction) => (
                <PlayerPredictionCard key={prediction.id} prediction={prediction} user={profile.user} />
              ))
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function CommunityRankingSection({ user }: { user: CommunityUser | null }) {
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  // Usuarios con el desglose abierto: ocupa una fila entera bajo el usuario.
  const [openBreakdowns, setOpenBreakdowns] = useState<string[]>([]);
  const toggleBreakdown = (userId: string) => setOpenBreakdowns((list) => (list.includes(userId) ? list.filter((id) => id !== userId) : [...list, userId]));
  const [ranking, setRanking] = useState<CommunityRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void communityFetch('/api/ranking')
      .then(async (response) => {
        if (!response.ok) throw new Error('Ranking unavailable');
        return (await response.json()) as { ranking?: CommunityRankingEntry[] };
      })
      .then((result) => setRanking(result.ranking ?? []))
      .catch(() => setRanking([]))
      .finally(() => setLoading(false));
  }, []);

  const myIndex = user ? ranking.findIndex((entry) => entry.userId === user.id) : -1;
  const me = myIndex >= 0 ? ranking[myIndex] : null;
  const goToMe = () => document.getElementById('mi-posicion')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  return (
    <>
      <Heading
        eyebrow="Temporada 2026/27"
        title="Clasificación"
        description="Los puntos de cada jornada se acumulan durante toda la temporada. En caso de empate, la clasificación se ordena alfabéticamente."
      />
      {me && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#153e72]/30 bg-sky-50 px-4 py-3">
          <p className="text-sm text-[#071527]">
            Tu posición: <strong className="text-lg font-black text-[#153e72]">{myIndex + 1}.º</strong> de {ranking.length} · <strong className="font-black text-[#a91d43]">{me.points} pts</strong>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={goToMe} className="rounded-lg bg-[#153e72] px-3 py-1.5 text-xs font-black text-white hover:bg-[#0f2f58]">
              Ver mi posición
            </button>
            {user && <DiplomaButton ranking={ranking} user={user} />}
          </div>
        </div>
      )}
      <Card className="overflow-hidden border-0 shadow-lg ring-slate-200">
        <CardHeader className="bg-[#071527] text-white">
          <CardTitle className="flex items-center gap-3 font-black">
            <span className="grid size-10 place-items-center rounded-xl bg-[#a91d43]">
              <Trophy className="size-5" />
            </span>
            Clasificación granota
          </CardTitle>
          <p className="mt-2 text-sm text-slate-300">
            Cada jornada puede sumar hasta 20 puntos. Pulsa «Ver desglose» para ver de dónde sale cada total.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="py-12 text-center text-sm font-bold text-slate-400">
              Cargando clasificación…
            </p>
          ) : ranking.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Trophy className="mx-auto size-10 text-slate-300" />
              <h2 className="mt-4 text-xl font-black text-[#071527]">
                La clasificación espera a sus primeros participantes
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Los usuarios aparecerán aquí cuando publiquen su predicción para la nueva jornada.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16 text-center">Pos.</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead className="text-center">Predicciones</TableHead>
                  <TableHead className="text-right">Puntos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranking.map((entry, index) => (
                  <Fragment key={entry.userId}>
                  <TableRow
                    id={entry.userId === user?.id ? 'mi-posicion' : undefined}
                    className={
                      entry.userId === user?.id
                        ? 'bg-sky-100 shadow-[inset_4px_0_0_#153e72] hover:bg-sky-100'
                        : index === 0
                          ? 'bg-amber-50/80 hover:bg-amber-100/80'
                          : undefined
                    }
                  >
                    <TableCell className={`text-center font-black ${index === 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                      {index + 1}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <CommunityAvatar nickname={entry.nickname} avatarUrl={entry.avatarUrl} />
                        <div>
                          <button
                            type="button"
                            onClick={() => setProfileUserId(entry.userId)}
                            title={`Ver el perfil de @${entry.nickname}`}
                            className="text-left font-bold text-[#071527] underline-offset-2 hover:text-[#a91d43] hover:underline"
                          >
                            @{entry.nickname}
                          </button>
                          {entry.userId === user?.id && (
                            <span className="ml-2 rounded-full bg-[#153e72] px-2 py-0.5 text-[10px] font-black uppercase text-white">Tú</span>
                          )}
                          {index === 0 && (
                            <Crown className="ml-2 inline size-5 fill-amber-400 text-amber-600" aria-label="Líder" />
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-bold">{entry.predictions}</TableCell>
                    <TableCell className="text-right text-xl font-black text-[#a91d43]">
                      <div className="flex flex-col items-end">
                        <strong>{entry.points} pts</strong>
                        <button
                          type="button"
                          onClick={() => toggleBreakdown(entry.userId)}
                          aria-expanded={openBreakdowns.includes(entry.userId)}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#153e72] underline"
                        >
                          Ver cómo se consiguen
                          <ChevronDown className={`size-3.5 transition ${openBreakdowns.includes(entry.userId) ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                  {openBreakdowns.includes(entry.userId) && (
                    <TableRow className="bg-slate-50 hover:bg-slate-50">
                      <TableCell colSpan={4} className="whitespace-normal p-3 sm:p-4">
                        <PointsBreakdown entry={entry} />
                      </TableCell>
                    </TableRow>
                  )}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="mt-4 text-center text-xs text-slate-400">
        {MAX_POINTS_PER_MATCH} puntos disponibles por jornada: formación, XI, resultado, goleadores y MVP. Pulsa un usuario para ver sus predicciones.
      </p>
      <PlayerProfileDialog userId={profileUserId} onClose={() => setProfileUserId(null)} />
    </>
  );
}

const breakdownCategories = [
  ['formation', 'Formación'],
  ['lineup', 'XI'],
  ['result', 'Resultado'],
  ['scorers', 'Goleadores'],
  ['mvp', 'MVP'],
] as const;

// "Ver cómo se consiguen": un partido por tarjeta, del mas reciente al mas antiguo (por fecha del partido), con los puntos de cada apartado.
// Los partidos que aun no se han jugado no puntuan todavia y no se listan.
function PointsBreakdown({ entry }: { entry: CommunityRankingEntry }) {
  const today = new Date().toISOString().slice(0, 10);
  const dateOf = (matchday: number) => levanteMatches.find((match) => match.matchday === matchday)?.date ?? '';
  const played = entry.matchBreakdowns
    .filter((match) => !dateOf(match.matchday) || dateOf(match.matchday) <= today)
    .sort((a, b) => dateOf(b.matchday).localeCompare(dateOf(a.matchday)) || b.matchday - a.matchday);
  return (
    <div className="text-left text-xs text-slate-600">
      <p className="pb-3 text-[10px] font-black uppercase tracking-wider text-slate-400">Del partido más reciente al más antiguo</p>
      {played.length === 0 ? (
        <p className="font-bold">Todavía no hay partidos puntuados.</p>
      ) : (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {played.map((match) => {
              const date = dateOf(match.matchday);
              const home = getLeagueTeamByName(match.homeTeam);
              const away = getLeagueTeamByName(match.awayTeam);
              return (
                <li key={`${entry.userId}-${match.matchday}`} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase ${isCupMatch(match) ? 'bg-amber-100 text-amber-800' : 'bg-[#153e72]/10 text-[#153e72]'}`}>
                        {matchdayShortLabel(match.matchday)}
                      </span>
                      {date && <small className="font-bold text-slate-400">{formatDate(date, true)}</small>}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${match.points > 0 ? 'bg-[#a91d43] text-white' : 'bg-slate-200 text-slate-500'}`}>
                      {match.points > 0 ? `+${match.points}` : '0'} pts
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] font-black text-[#071527]">
                    <TeamCrest teamName={match.homeTeam} size="sm" />
                    <span className="truncate">{home?.shortName ?? match.homeTeam}</span>
                    <span className="text-slate-300">–</span>
                    <TeamCrest teamName={match.awayTeam} size="sm" />
                    <span className="truncate">{away?.shortName ?? match.awayTeam}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#153e72] to-[#a91d43]" style={{ width: `${Math.min(100, (match.points / MAX_POINTS_PER_MATCH) * 100)}%` }} />
                  </div>
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {breakdownCategories.map(([key, label]) => {
                      const earned = match.breakdown[key];
                      return (
                        <li key={key} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${earned ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>
                          {earned ? <CheckCircle2 className="size-3" /> : <Minus className="size-3" />}
                          {label}{earned ? ` +${earned}` : ''}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
        </ol>
      )}
    </div>
  );
}

// Todo lo que el usuario puso en una prediccion: resultado, formacion, once por lineas, goleadores y MVP.
function PredictionDetail({ prediction, match }: { prediction: CommunityPrediction; match: LevanteMatch | undefined }) {
  const playerName = (playerId: string) => levantePlayers.find((player) => player.id === playerId)?.displayName ?? playerId;
  const slots = prediction.lineup ? formations[prediction.lineup.formation]?.slots ?? [] : [];
  const lines: Array<[string, string]> = [['POR', 'GOALKEEPER'], ['DEF', 'DEFENDER'], ['MED', 'MIDFIELDER'], ['ATA', 'FORWARD']];
  const goalCounts = new Map<string, number>();
  for (const playerId of prediction.scorers) goalCounts.set(playerId, (goalCounts.get(playerId) ?? 0) + 1);
  return (
    <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 text-sm">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-black uppercase tracking-wider text-[#a91d43]">Resultado</p>
          <p className="mt-1 font-black text-[#071527]">
            {match ? `${match.homeTeam} ` : ''}{prediction.homeScore} — {prediction.awayScore}{match ? ` ${match.awayTeam}` : ''}
          </p>
        </div>
        <div className="rounded-xl bg-[#071527] p-3 text-white">
          <p className="text-[10px] font-black uppercase tracking-wider text-sky-200">Formación</p>
          <p className="mt-1 text-lg font-black">{prediction.lineup?.formation ?? '—'}</p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-[#a91d43]">XI titular</p>
        {prediction.lineup ? (
          <div className="space-y-1.5">
            {lines.map(([label, position]) => {
              const names = prediction.lineup!.players
                .map((playerId, index) => ({ playerId, slot: slots[index] }))
                .filter((item) => item.slot?.position === position)
                .map((item) => `${playerName(item.playerId)} (${item.slot.label})`);
              return names.length === 0 ? null : (
                <p key={label} className="rounded-lg bg-slate-50 px-3 py-1.5 text-slate-600">
                  <b className="mr-2 text-[#153e72]">{label}:</b>
                  {names.join(', ')}
                </p>
              );
            })}
          </div>
        ) : (
          <p className="text-slate-500">Sin once.</p>
        )}
      </div>
      <div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-[#a91d43]">⚽ Goleadores del Levante</p>
        {goalCounts.size === 0 ? (
          <p className="text-slate-500">Ninguno (el Levante no marca).</p>
        ) : (
          <p className="text-slate-700">
            {[...goalCounts].map(([playerId, count]) => (count > 1 ? `${playerName(playerId)} (${count} goles)` : playerName(playerId))).join(', ')}
          </p>
        )}
      </div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
        <p className="text-[10px] font-black uppercase tracking-wider text-amber-700">⭐ MVP</p>
        <p className="mt-1 font-bold">{prediction.mvp ? playerName(prediction.mvp) : 'Sin MVP'}</p>
      </div>
    </div>
  );
}

function ProfilePredictionCard({ prediction }: { prediction: CommunityPrediction }) {
  const [open, setOpen] = useState(false);
  const match = levanteMatches.find((item) => item.id === prediction.matchId);
  return (
    <Card className="border-0 shadow-sm ring-slate-200">
      <CardContent>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="mb-3 flex w-full items-center justify-between gap-2 rounded-lg border border-[#153e72]/20 bg-sky-50 px-3 py-1.5 text-xs font-black text-[#153e72] hover:bg-sky-100"
        >
          {open ? 'Ocultar predicción completa' : 'Ver predicción completa'}
          <ChevronDown className={`size-4 transition ${open ? 'rotate-180' : ''}`} />
        </button>
        <small className="font-black uppercase tracking-wider text-[#a91d43]">
          {match ? matchdayLongLabel(match.matchday) : 'Predicción'}
        </small>
        <p className="mt-2 font-bold text-[#071527]">
          {match ? `${match.homeTeam} — ${match.awayTeam}` : prediction.matchId}
        </p>
        <strong className="mt-4 block rounded-2xl bg-slate-50 py-3 text-center text-2xl text-[#071527]">
          {prediction.homeScore} — {prediction.awayScore}
        </strong>
        {open && <PredictionDetail prediction={prediction} match={match} />}
      </CardContent>
    </Card>
  );
}

export function ProfileSection({
  user,
  openSettings,
  onUserUpdated,
}: {
  user: CommunityUser | null;
  openSettings: () => void;
  onUserUpdated: (user: CommunityUser) => void;
}) {
  const [predictions, setPredictions] = useState<CommunityPrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  useEffect(() => {
    if (!user) {
      setPredictions([]);
      return;
    }
    setLoading(true);
    void communityFetch('/api/predictions?mine=1')
      .then(
        async (response) =>
          (await response.json()) as { predictions?: CommunityPrediction[] },
      )
      .then((result) => setPredictions(result.predictions ?? []))
      .catch(() => setPredictions([]))
      .finally(() => setLoading(false));
  }, [user]);
  const changePassword = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setSavingPassword(true);
    setPasswordMessage('');
    try {
      const response = await communityFetch('/api/session', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'No se pudo cambiar la contraseña.');
      setCurrentPassword('');
      setNewPassword('');
      setPasswordMessage('Contraseña cambiada.');
      setPasswordOpen(false);
    } catch (error) {
      setPasswordMessage(error instanceof Error ? error.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setSavingPassword(false);
    }
  };
  return (
    <>
      <Heading
        eyebrow="Tu espacio"
        title="Perfil granota"
        description="Tu actividad y tus números de esta temporada."
        action={
          <Button variant="outline" onClick={openSettings}>
            <Settings />
            Ajustes
          </Button>
        }
      />
      {!user ? (
        <>
          <Registration
            open={loginOpen}
            onOpenChange={setLoginOpen}
            onRegistered={(registeredUser) => {
              onUserUpdated(registeredUser);
              setLoginOpen(false);
            }}
          />
          <Card className="border-0 bg-[#071527] text-white ring-0">
            <CardContent className="py-10 text-center">
              <UserRound className="mx-auto size-10 text-sky-300" />
              <h2 className="mt-4 text-xl font-black">
                Todavía no has iniciado sesión
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Inicia sesión con tu apodo y contraseña para ver tu perfil y
                publicar predicciones en La Grada.
              </p>
              <Button
                onClick={() => setLoginOpen(true)}
                className="mt-5 bg-[#a91d43] font-black text-white"
              >
                Iniciar sesión
              </Button>
            </CardContent>
          </Card>
        </>
      ) : (
        <div className="space-y-6">
          <Card className="border-0 bg-[#071527] text-white ring-0">
            <CardContent className="text-center">
              <div className="mx-auto w-fit rounded-full ring-4 ring-white/20">
                <CommunityAvatar nickname={user.nickname} avatarUrl={user.avatarUrl} size="lg" />
              </div>
              <h2 className="mt-4 text-2xl font-black">@{user.nickname}</h2>
              <p className="mt-2 text-sm text-slate-300">
                {predictions.length} {predictions.length === 1 ? 'predicción publicada' : 'predicciones publicadas'}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setPasswordOpen((open) => !open);
                  setPasswordMessage('');
                }}
                className="mt-4 border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <KeyRound className="size-4" />
                Cambiar contraseña
              </Button>
            </CardContent>
          </Card>
          {passwordOpen && (
            <Card className="border-0 shadow-sm ring-slate-200">
              <CardContent>
                <form className="space-y-3" onSubmit={(event) => void changePassword(event)}>
                  <h2 className="font-black text-[#071527]">Cambiar contraseña</h2>
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    placeholder="Contraseña actual"
                    required
                    minLength={4}
                    aria-label="Contraseña actual"
                  />
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Nueva contraseña"
                    required
                    minLength={4}
                    aria-label="Nueva contraseña"
                  />
                  {passwordMessage && <p className="text-sm font-bold text-[#a91d43]">{passwordMessage}</p>}
                  <Button type="submit" disabled={savingPassword} className="bg-[#a91d43] font-black text-white">
                    {savingPassword ? 'Guardando…' : 'Guardar contraseña'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
          <div>
            <h2 className="mb-4 text-xl font-black text-[#071527]">
              Mis predicciones
            </h2>
            {loading ? (
              <p className="text-sm font-bold text-slate-400">
                Cargando tus predicciones…
              </p>
            ) : predictions.length === 0 ? (
              <Card className="border-0 shadow-sm ring-slate-200">
                <CardContent className="py-8 text-center text-sm text-slate-500">
                  Aún no has publicado ninguna predicción.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {predictions.map((prediction) => (
                  <ProfilePredictionCard key={prediction.id} prediction={prediction} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
