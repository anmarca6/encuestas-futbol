import pCunatImage from '@/JugadoresDelLevante2627/PabloCampos.webp';
import mathewRyanImage from '@/JugadoresDelLevante2627/MathewRyan.webp';
import alexPrimoImage from '@/JugadoresDelLevante2627/AlexPrimo.webp';
import aissaMandiImage from '@/JugadoresDelLevante2627/AÏssaMandi.webp';
import ndukweImage from '@/JugadoresDelLevante2627/Ndukwe.webp';
import delaImage from '@/JugadoresDelLevante2627/Dela.webp';
import cabelloImage from '@/JugadoresDelLevante2627/Cabello.webp';
import victorGarciaImage from '@/JugadoresDelLevante2627/VíctorGarcía.webp';
import jeremyToljanImage from '@/JugadoresDelLevante2627/JeremyToljan.webp';
import manuSanchezImage from '@/JugadoresDelLevante2627/ManuSánchez.webp';
import nachoPerezImage from '@/JugadoresDelLevante2627/NachoPérez.webp';
import marcSantosImage from '@/JugadoresDelLevante2627/MarcSantos.webp';
import axelTapeImage from '@/JugadoresDelLevante2627/AxelTape.webp';
import hugoSoteloImage from '@/JugadoresDelLevante2627/HugoSotelo.webp';
import daniRequenaImage from '@/JugadoresDelLevante2627/DaniRequena.webp';
import olasagastiImage from '@/JugadoresDelLevante2627/Olasagasti.webp';
import enzoBardeliImage from '@/JugadoresDelLevante2627/EnzoBardeli.webp';
import thiagoFernandezImage from '@/JugadoresDelLevante2627/ThiagoFernández.webp';
import pacoCortesImage from '@/JugadoresDelLevante2627/PacoCortés.webp';
import ratkovImage from '@/JugadoresDelLevante2627/Ratkov.webp';
import rogerBrugueImage from '@/JugadoresDelLevante2627/RogerBrugué.webp';
import ivanRomeroImage from '@/JugadoresDelLevante2627/IvánRomero.webp';
import musuayiImage from '@/JugadoresDelLevante2627/Musuayi.webp';
import ettaEyongImage from '@/JugadoresDelLevante2627/EttaEyong.webp';
import oriolReyImage from '@/JugadoresDelLevante2627/OriolRey.webp';
import usedoImage from '@/JugadoresDelLevante2627/usedo.webp';
import nakohaImage from '@/JugadoresDelLevante2627/nakoha.webp';
import iGaldinImage from '@/JugadoresDelLevante2627/ihor.webp';
import calatravaImage from '@/JugadoresDelLevante2627/calatrava.webp';
import aldiNurgaliImage from '@/JugadoresDelLevante2627/nurgali.webp';
import luismiPerezImage from '@/JugadoresDelLevante2627/LuismiPérez.webp';
import pabloRosonImage from '@/JugadoresDelLevante2627/PabloRosón.webp';
import aitorManzanedoImage from '@/JugadoresDelLevante2627/AitorManzanedo.webp';
import moyaImage from '@/JugadoresDelLevante2627/Moya.webp';
import dominikPrpicImage from '@/JugadoresDelLevante2627/DominikPrpic.webp';

export const LEVANTE_TEAM = 'Levante UD' as const;
export const LEVANTE_SEASON = '2026/2027' as const;
export const LEVANTE_COMPETITION = 'LaLiga' as const;
export const COPA_DEL_REY = 'Copa del Rey' as const;
export type MatchCompetition = typeof LEVANTE_COMPETITION | typeof COPA_DEL_REY;
// La Copa del Rey comparte la numeracion de "jornada" con la Liga: la ronda 1 de Copa es la 101, la 2 es la 102, etc.
// Asi sus informes oficiales, MVP y pronosticos (que se guardan por numero) no chocan con los de Liga.
export const CUP_MATCHDAY_OFFSET = 100;
export const isCupMatchday = (matchday: number) => matchday > CUP_MATCHDAY_OFFSET;
export const isCupMatch = (match: { matchday: number }) => isCupMatchday(match.matchday);
export const matchdayShortLabel = (matchday: number) => (isCupMatchday(matchday) ? 'Copa' : `J${matchday}`);
export const matchdayLongLabel = (matchday: number) =>
  isCupMatchday(matchday) ? `Copa del Rey · ${matchday - CUP_MATCHDAY_OFFSET}.ª ronda` : `Jornada ${matchday}`;
// Partido aplazado con nueva fecha ya fijada (sigue siendo pronosticable en su nueva fecha).
export const isRescheduledMatch = (match: { originalDate?: string; status: MatchStatus }) => Boolean(match.originalDate) && match.status === 'SCHEDULED';
export const matchShortLabel = (match: { matchday: number }) => matchdayShortLabel(match.matchday);
export const matchLongLabel = (match: { matchday: number }) => matchdayLongLabel(match.matchday);

export type MatchStatus = 'FINISHED' | 'SCHEDULED' | 'POSTPONED';
export interface MatchGoal {
  playerName: string;
  team: string;
  minute: number;
}
export interface LevanteMatch {
  id: string;
  season: typeof LEVANTE_SEASON;
  competition: MatchCompetition;
  matchday: number;
  date: string;
  kickoffTime: string | null;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  goals: MatchGoal[];
  tags: string[];
  // Si el partido se aplazo y ya tiene nueva fecha: la fecha original. Con esto el partido sigue "programado" (en su nueva fecha) pero se muestra como aplazado.
  originalDate?: string;
}
export interface LevanteMatchReport {
  formation: string;
  lineup: {
    goalkeeper: string[];
    defenders: string[];
    midfielders: string[];
    attackers: string[];
  };
  levanteGoals: Array<{ playerName: string; minutes: number[] }>;
  mvp: { playerName: string; reason: string };
}
type MatchSeed = [
  number,
  string,
  string,
  string,
  number | null,
  number | null,
  MatchStatus,
  MatchGoal[]?,
];

const matchSeeds: MatchSeed[] = [
  [
    1,
    '2026-08-16',
    'RCD Espanyol',
    LEVANTE_TEAM,
    3,
    0,
    'FINISHED',
    [
      { playerName: 'Roberto Fernández', team: 'RCD Espanyol', minute: 5 },
      { playerName: 'Roberto Fernández', team: 'RCD Espanyol', minute: 40 },
      { playerName: 'Tyrhys Dolan', team: 'RCD Espanyol', minute: 80 },
    ],
  ],
  [2, '2026-08-24', 'CA Osasuna', LEVANTE_TEAM, 0, 0, 'FINISHED', []],
  [
    3,
    '2026-08-29',
    LEVANTE_TEAM,
    'Real Betis',
    5,
    2,
    'FINISHED',
    [
      { playerName: 'Dela', team: LEVANTE_TEAM, minute: 24 },
      { playerName: 'Bartra', team: 'Real Betis', minute: 34 },
      { playerName: 'Enzo Bardeli', team: LEVANTE_TEAM, minute: 46 },
      { playerName: 'Riquelme', team: 'Real Betis', minute: 49 },
      { playerName: 'Roger Brugué', team: LEVANTE_TEAM, minute: 56 },
      { playerName: 'Roger Brugué', team: LEVANTE_TEAM, minute: 70 },
      { playerName: 'Olasagasti', team: LEVANTE_TEAM, minute: 95 },
    ],
  ],
  [4, '2026-09-06', 'Málaga CF', LEVANTE_TEAM, 0, 0, 'FINISHED', []],
  [
    5,
    '2026-09-13',
    LEVANTE_TEAM,
    'FC Barcelona',
    2,
    4,
    'FINISHED',
    [
      { playerName: 'Iván Romero', team: LEVANTE_TEAM, minute: 79 },
      { playerName: 'Roger Brugué', team: LEVANTE_TEAM, minute: 88 },
      { playerName: 'Robert Lewandowski', team: 'FC Barcelona', minute: 12 },
      { playerName: 'Lamine Yamal', team: 'FC Barcelona', minute: 21 },
      { playerName: 'Raphinha', team: 'FC Barcelona', minute: 52 },
      { playerName: 'Raphinha', team: 'FC Barcelona', minute: 78 },
    ],
  ],
  [6, '2026-10-21', LEVANTE_TEAM, 'Athletic Club', null, null, 'SCHEDULED'],
  [7, '2026-09-20', 'Villarreal CF', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [8, '2026-10-12', LEVANTE_TEAM, 'Sevilla FC', null, null, 'SCHEDULED'],
  [9, '2026-10-18', 'RC Deportivo', LEVANTE_TEAM, 1, 1, 'FINISHED'],
  [10, '2026-10-25', 'Real Sociedad', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [
    11,
    '2026-11-01',
    LEVANTE_TEAM,
    'Atlético de Madrid',
    null,
    null,
    'SCHEDULED',
  ],
  [12, '2026-11-08', 'Celta', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [13, '2026-11-22', LEVANTE_TEAM, 'Elche CF', null, null, 'SCHEDULED'],
  [
    14,
    '2026-11-27',
    LEVANTE_TEAM,
    'Real Racing Club de Santander',
    1,
    3,
    'FINISHED',
  ],
  [15, '2026-12-06', 'Rayo Vallecano', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [16, '2026-12-13', LEVANTE_TEAM, 'Deportivo Alavés', null, null, 'SCHEDULED'],
  [17, '2026-12-20', 'Getafe CF', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [18, '2027-01-03', LEVANTE_TEAM, 'Valencia CF', null, null, 'SCHEDULED'],
  [19, '2027-01-10', 'Real Madrid', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [20, '2027-01-17', LEVANTE_TEAM, 'RCD Espanyol', null, null, 'SCHEDULED'],
  [21, '2027-01-24', 'Athletic Club', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [22, '2027-01-31', LEVANTE_TEAM, 'Real Sociedad', null, null, 'SCHEDULED'],
  [23, '2027-02-07', 'Elche CF', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [24, '2027-02-14', LEVANTE_TEAM, 'Málaga CF', null, null, 'SCHEDULED'],
  [25, '2027-02-21', 'FC Barcelona', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [26, '2027-02-28', LEVANTE_TEAM, 'RC Deportivo', null, null, 'SCHEDULED'],
  [27, '2027-03-07', 'Valencia CF', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [28, '2027-03-14', 'Real Betis', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [29, '2027-03-21', LEVANTE_TEAM, 'CA Osasuna', null, null, 'SCHEDULED'],
  [30, '2027-04-04', LEVANTE_TEAM, 'Rayo Vallecano', null, null, 'SCHEDULED'],
  [
    31,
    '2027-04-11',
    'Atlético de Madrid',
    LEVANTE_TEAM,
    null,
    null,
    'SCHEDULED',
  ],
  [32, '2027-04-18', LEVANTE_TEAM, 'Villarreal CF', null, null, 'SCHEDULED'],
  [33, '2027-04-21', 'Sevilla FC', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [34, '2027-05-02', LEVANTE_TEAM, 'Real Madrid', null, null, 'SCHEDULED'],
  [35, '2027-05-09', 'Deportivo Alavés', LEVANTE_TEAM, null, null, 'SCHEDULED'],
  [36, '2027-05-16', LEVANTE_TEAM, 'Getafe CF', null, null, 'SCHEDULED'],
  [
    37,
    '2027-05-23',
    'Real Racing Club de Santander',
    LEVANTE_TEAM,
    null,
    null,
    'SCHEDULED',
  ],
  [38, '2027-05-30', LEVANTE_TEAM, 'Celta', null, null, 'SCHEDULED'],
];

const leagueMatches: LevanteMatch[] = matchSeeds.map(
  ([
    matchday,
    date,
    homeTeam,
    awayTeam,
    homeScore,
    awayScore,
    status,
    goals = [],
  ]) => ({
    id: `laliga-2026-27-j${matchday}`,
    season: LEVANTE_SEASON,
    competition: LEVANTE_COMPETITION,
    matchday,
    date,
    kickoffTime: ({ 4: '18:30', 5: '16:15', 6: '20:00', 7: '18:30', 8: '21:00' } as Record<number, string>)[matchday] ?? null,
    homeTeam,
    awayTeam,
    homeScore,
    awayScore,
    status,
    goals,
    tags:
      homeTeam === 'Valencia CF' || awayTeam === 'Valencia CF' ? ['DERBY'] : [],
  }),
);

// Copa del Rey: [ronda, fecha, local, visitante, goles local, goles visitante, estado, hora, fecha original si se aplazo, goles]
type CupSeed = [number, string, string, string, number | null, number | null, MatchStatus, string | null, string | undefined, MatchGoal[]?];
const cupSeeds: CupSeed[] = [
  // Aplazado dos veces (28/10 y 5/11) y jugado el 12/11 a las 19:00: 1-2 tras la prorroga (el minuto 123 es de la prorroga).
  [
    1,
    '2026-11-12',
    'CD Tarancón',
    LEVANTE_TEAM,
    1,
    2,
    'FINISHED',
    '19:00',
    undefined,
    [
      { playerName: 'Nieto', team: 'CD Tarancón', minute: 53 },
      { playerName: 'Petar Ratkov', team: LEVANTE_TEAM, minute: 79 },
      { playerName: 'Dela', team: LEVANTE_TEAM, minute: 123 },
    ],
  ],
  // 2.ª ronda: el Levante UD cae eliminado (2-0). Los goles son del Antequera.
  [
    2,
    '2026-12-01',
    'Antequera CF',
    LEVANTE_TEAM,
    2,
    0,
    'FINISHED',
    '19:00',
    undefined,
    [
      { playerName: 'Adrià Gené', team: 'Antequera CF', minute: 48 },
      { playerName: 'Destiny', team: 'Antequera CF', minute: 71 },
    ],
  ],
];
const cupMatches: LevanteMatch[] = cupSeeds.map(([round, date, homeTeam, awayTeam, homeScore, awayScore, status, kickoffTime, originalDate, goals = []]) => ({
  id: `copa-2026-27-r${round}`,
  season: LEVANTE_SEASON,
  competition: COPA_DEL_REY,
  matchday: CUP_MATCHDAY_OFFSET + round,
  date,
  kickoffTime,
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  status,
  goals,
  tags: [],
  ...(originalDate ? { originalDate } : {}),
}));

export const levanteMatches: LevanteMatch[] = [...leagueMatches, ...cupMatches];

const repeatedLineup = {
  goalkeeper: ['Mathew Ryan'],
  defenders: ['Nacho Pérez', 'Dela', 'Aïssa Mandi', 'Manu Sánchez'],
  midfielders: ['Oriol Rey', 'Enzo Bardeli', 'Olasagasti'],
  attackers: ['Roger Brugué', 'Iván Romero', 'Thiago Fernández'],
};

export const levanteMatchReports: Record<number, LevanteMatchReport> = {
  1: {
    formation: '4-2-3-1',
    lineup: {
      goalkeeper: ['Mathew Ryan'],
      defenders: ['Nacho Pérez', 'Aïssa Mandi', 'Dela', 'Manu Sánchez'],
      midfielders: ['Oriol Rey', 'Olasagasti', 'Carlos Álvarez'],
      attackers: ['Víctor García', 'Iván Romero', 'Paco Cortés'],
    },
    levanteGoals: [],
    mvp: {
      playerName: 'Mathew Ryan',
      reason:
        'Pese a encajar tres goles, evitó que la derrota fuera todavía mayor con varias intervenciones.',
    },
  },
  2: {
    formation: '4-1-4-1',
    lineup: repeatedLineup,
    levanteGoals: [],
    mvp: {
      playerName: 'Mathew Ryan',
      reason:
        'Decisivo con varias paradas ante Osasuna y clave para mantener el 0-0.',
    },
  },
  3: {
    formation: '4-1-4-1',
    lineup: repeatedLineup,
    levanteGoals: [
      { playerName: 'Dela', minutes: [24] },
      { playerName: 'Enzo Bardeli', minutes: [46] },
      { playerName: 'Roger Brugué', minutes: [56, 70] },
      { playerName: 'Olasagasti', minutes: [95] },
    ],
    mvp: {
      playerName: 'Roger Brugué',
      reason:
        'Doblete y pieza fundamental en la segunda parte en la que el Levante rompió el partido.',
    },
  },
  4: {
    formation: '4-1-4-1',
    lineup: repeatedLineup,
    levanteGoals: [],
    mvp: {
      playerName: 'Mathew Ryan',
      reason: 'Paró un penalti a Chupe y volvió a mantener la portería a cero.',
    },
  },
  5: {
    formation: '4-4-2',
    lineup: {
      goalkeeper: ['Mathew Ryan'],
      defenders: ['Jeremy Toljan', 'Aïssa Mandi', 'Dela', 'Manu Sánchez'],
      midfielders: ['Víctor García', 'Hugo Sotelo', 'Olasagasti', 'Roger Brugué'],
      attackers: ['Dani Requena', 'Petar Ratkov'],
    },
    levanteGoals: [
      { playerName: 'Iván Romero', minutes: [79] },
      { playerName: 'Roger Brugué', minutes: [88] },
    ],
    mvp: {
      playerName: 'Roger Brugué',
      reason: 'Marcó y dio continuidad al ataque del Levante en un partido muy intenso ante el Barça.',
    },
  },
};

export type PlayerPosition =
  | 'GOALKEEPER'
  | 'DEFENDER'
  | 'MIDFIELDER'
  | 'FORWARD';
export interface LevantePlayer {
  id: string;
  number: number | null;
  displayName: string;
  position: PlayerPosition;
  image: string | null;
  possibleDeparture: boolean;
}
export const levantePlayers: LevantePlayer[] = [
  {
    id: 'p-cunat',
    number: 1,
    displayName: 'P. Cuñat',
    position: 'GOALKEEPER',
    image: pCunatImage.src,
    possibleDeparture: false,
  },
  {
    id: 'mathew-ryan',
    number: 13,
    displayName: 'Mathew Ryan',
    position: 'GOALKEEPER',
    image: mathewRyanImage.src,
    possibleDeparture: false,
  },
  {
    id: 'alex-primo',
    number: 32,
    displayName: 'Álex Primo',
    position: 'GOALKEEPER',
    image: alexPrimoImage.src,
    possibleDeparture: false,
  },
  {
    id: 'i-galdin',
    number: 36,
    displayName: 'I. Galdin',
    position: 'GOALKEEPER',
    image: iGaldinImage.src,
    possibleDeparture: false,
  },
  {
    id: 'aissa-mandi',
    number: 2,
    displayName: 'Aïssa Mandi',
    position: 'DEFENDER',
    image: aissaMandiImage.src,
    possibleDeparture: false,
  },
  {
    id: 'ndukwe',
    number: 3,
    displayName: 'Ndukwe',
    position: 'DEFENDER',
    image: ndukweImage.src,
    possibleDeparture: false,
  },
  {
    id: 'dela',
    number: 4,
    displayName: 'Dela',
    position: 'DEFENDER',
    image: delaImage.src,
    possibleDeparture: false,
  },
  {
    id: 'cabello',
    number: 14,
    displayName: 'Cabello',
    position: 'DEFENDER',
    image: cabelloImage.src,
    possibleDeparture: false,
  },
  {
    id: 'victor-garcia',
    number: 17,
    displayName: 'Víctor García',
    position: 'DEFENDER',
    image: victorGarciaImage.src,
    possibleDeparture: false,
  },
  {
    id: 'jeremy-toljan',
    number: 22,
    displayName: 'Jeremy Toljan',
    position: 'DEFENDER',
    image: jeremyToljanImage.src,
    possibleDeparture: false,
  },
  {
    id: 'manu-sanchez',
    number: 23,
    displayName: 'Manu Sánchez',
    position: 'DEFENDER',
    image: manuSanchezImage.src,
    possibleDeparture: false,
  },
  {
    id: 'nacho-perez',
    number: 29,
    displayName: 'Nacho Pérez',
    position: 'DEFENDER',
    image: nachoPerezImage.src,
    possibleDeparture: false,
  },
  {
    id: 'aitor-manzanedo',
    number: 31,
    displayName: 'Aitor Manzanedo',
    position: 'DEFENDER',
    image: aitorManzanedoImage.src,
    possibleDeparture: false,
  },
  {
    id: 'marc-santos',
    number: 33,
    displayName: 'Marc Santos',
    position: 'DEFENDER',
    image: marcSantosImage.src,
    possibleDeparture: false,
  },
  {
    id: 'nakoha',
    number: 35,
    displayName: 'Nakoha',
    position: 'DEFENDER',
    image: nakohaImage.src,
    possibleDeparture: false,
  },
  {
    id: 'moya',
    number: 39,
    displayName: 'Moya',
    position: 'DEFENDER',
    image: moyaImage.src,
    possibleDeparture: false,
  },
  {
    // Fichaje: aun sin dorsal ni foto oficial (se usa una imagen generica).
    id: 'dominik-prpic',
    number: null,
    displayName: 'Dominik Prpić',
    position: 'DEFENDER',
    image: dominikPrpicImage.src,
    possibleDeparture: false,
  },
  {
    id: 'axel-tape',
    number: 16,
    displayName: 'Axel Tape',
    position: 'MIDFIELDER',
    image: axelTapeImage.src,
    possibleDeparture: false,
  },
  {
    id: 'hugo-sotelo',
    number: 5,
    displayName: 'Hugo Sotelo',
    position: 'MIDFIELDER',
    image: hugoSoteloImage.src,
    possibleDeparture: false,
  },
  {
    id: 'dani-requena',
    number: 6,
    displayName: 'Dani Requena',
    position: 'MIDFIELDER',
    image: daniRequenaImage.src,
    possibleDeparture: false,
  },
  {
    id: 'olasagasti',
    number: 8,
    displayName: 'Olasagasti',
    position: 'MIDFIELDER',
    image: olasagastiImage.src,
    possibleDeparture: false,
  },
  {
    id: 'enzo-bardeli',
    number: 18,
    displayName: 'Enzo Bardeli',
    position: 'MIDFIELDER',
    image: enzoBardeliImage.src,
    possibleDeparture: false,
  },
  {
    id: 'oriol-rey',
    number: 20,
    displayName: 'Oriol Rey',
    position: 'MIDFIELDER',
    image: oriolReyImage.src,
    possibleDeparture: false,
  },
  {
    id: 'thiago-fernandez',
    number: 24,
    displayName: 'Thiago Fernández',
    position: 'MIDFIELDER',
    image: thiagoFernandezImage.src,
    possibleDeparture: false,
  },
  {
    id: 'paco-cortes',
    number: 27,
    displayName: 'Paco Cortés',
    position: 'MIDFIELDER',
    image: pacoCortesImage.src,
    possibleDeparture: false,
  },
  {
    id: 'pablo-roson',
    number: 28,
    displayName: 'Pablo Rosón',
    position: 'MIDFIELDER',
    image: pabloRosonImage.src,
    possibleDeparture: false,
  },
  {
    id: 'm-usedo',
    number: 34,
    displayName: 'M. Usedo',
    position: 'MIDFIELDER',
    image: usedoImage.src,
    possibleDeparture: false,
  },
  {
    id: 'nurgali',
    number: 37,
    displayName: 'Aldi Nurgali',
    position: 'MIDFIELDER',
    image: aldiNurgaliImage.src,
    possibleDeparture: false,
  },
  {
    id: 'calatrava',
    number: 38,
    displayName: 'Calatrava',
    position: 'MIDFIELDER',
    image: calatravaImage.src,
    possibleDeparture: false,
  },
  {
    id: 'ratkov',
    number: 10,
    displayName: 'Petar Ratkov',
    position: 'FORWARD',
    image: ratkovImage.src,
    possibleDeparture: false,
  },
  {
    id: 'roger-brugue',
    number: 7,
    displayName: 'Roger Brugué',
    position: 'FORWARD',
    image: rogerBrugueImage.src,
    possibleDeparture: false,
  },
  {
    id: 'ivan-romero',
    number: 9,
    displayName: 'Iván Romero',
    position: 'FORWARD',
    image: ivanRomeroImage.src,
    possibleDeparture: false,
  },
  {
    id: 'musuayi',
    number: 11,
    displayName: 'Musuayi',
    position: 'FORWARD',
    image: musuayiImage.src,
    possibleDeparture: false,
  },
  {
    id: 'etta-eyong',
    number: 21,
    displayName: 'Etta Eyong',
    position: 'FORWARD',
    image: ettaEyongImage.src,
    possibleDeparture: false,
  },
  {
    id: 'luismi-perez',
    number: 26,
    displayName: 'Luismi Pérez',
    position: 'FORWARD',
    image: luismiPerezImage.src,
    possibleDeparture: false,
  },
];
export const levanteCoachingStaff = {
  headCoach: {
    id: 'luis-castro',
    displayName: 'Luís Castro',
    role: 'HEAD_COACH' as const,
  },
  assistantCoach: {
    id: 'carlos-garcia',
    displayName: 'Carlos Garcia',
    role: 'ASSISTANT_COACH' as const,
  },
};
