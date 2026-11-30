const KM = 1_000;
const AU_M = 149_597_870_700;
const LY_M = 9_460_730_472_580_800;

export const ALTITUDE_FACTS = Object.freeze([
  { points: 156, meters: 116, text: 'Hyperion, the tallest tree on Earth (116 m)' },
  { points: 230, meters: 828, text: 'The Burj Khalifa, the tallest building on Earth (828 m)' },
  { points: 273, meters: 1500, text: 'About where a cumulus cloud base sits (1,500 m)' },
  { points: 380, meters: 4810, text: 'About the height of Mont Blanc (4,810 m)' },
  { points: 412, meters: 6000, text: 'Thunderclouds can tower this high, and higher (6,000 m)' },
  { points: 514, meters: 8849, text: 'The summit of Mount Everest (8,849 m)' },
  { points: 617, meters: 11 * KM, text: 'Typical cruising altitude for an airliner (11 km)' },
  { points: 654, meters: 12 * KM, text: 'The jet stream, winds over 200 km/h blowing east (12 km)' },
  { points: 746, meters: 18 * KM, text: 'Concorde cruising altitude, retired in 2003 (18 km)' },
  { points: 778, meters: 21 * KM, text: 'The height the U-2 spy plane flies at (21 km)' },
  { points: 947, meters: 39 * KM, text: 'Felix Baumgartner jump in 2012 (39 km)' },
  { points: 1347, meters: 75 * KM, text: 'Where most meteors burn up (75 km)' },
  { points: 1448, meters: 82 * KM, text: 'Noctilucent clouds, the highest clouds on Earth (82 km)' },
  { points: 1700, meters: 95 * KM, text: 'About -90 C, the coldest point in the atmosphere (95 km)' },
  { points: 1800, meters: 100 * KM, text: 'Space begins at the Karman line (100 km)' },
  { points: 2167, meters: 250 * KM, text: 'Most auroras glow between 100 and 300 km up (250 km)' },
  { points: 2319, meters: 408 * KM, text: 'The International Space Station (408 km)' },
  { points: 2343, meters: 535 * KM, text: 'The Hubble Space Telescope (535 km)' },
  { points: 2546, meters: 6000 * KM, text: 'The inner Van Allen radiation belt (6,000 km)' },
  { points: 2640, meters: 20200 * KM, text: 'GPS satellites, timed to nanoseconds (20,200 km)' },
  { points: 2820, meters: 35786 * KM, text: 'Geostationary orbit, one fixed spot in the sky (35,786 km)' },
  { points: 3252, meters: 384400 * KM, text: 'The Moon, on average (384,400 km)' },
  { points: 3611, meters: 1_500_000 * KM, text: 'The James Webb Space Telescope at L2 (1.5M km)' },
  { points: 3975, meters: 38_000_000 * KM, text: 'Venus at its closest approach to Earth (38M km)' },
  { points: 4075, meters: 55_000_000 * KM, text: 'Mars at its closest approach to Earth (55M km)' },
  { points: 4375, meters: 0.5 * AU_M, text: 'Mercury at its closest approach to Earth (0.5 AU)' },
  { points: 4720, meters: 1 * AU_M, text: 'One astronomical unit, Earth to the Sun (1 AU)' },
  { points: 5569, meters: 3.9 * AU_M, text: 'Jupiter at its closest approach to Earth (3.9 AU)' },
  { points: 6080, meters: 8 * AU_M, text: 'Saturn at its closest approach to Earth (8 AU)' },
  { points: 6520, meters: 17.3 * AU_M, text: 'Uranus at its closest approach to Earth (17.3 AU)' },
  { points: 6910, meters: 28.8 * AU_M, text: 'Neptune at its closest approach to Earth (28.8 AU)' },
  { points: 7030, meters: 34 * AU_M, text: 'Pluto, currently about here in its orbit (34 AU)' },
  { points: 7457, meters: 120 * AU_M, text: 'The heliopause, where the solar wind gives out (120 AU)' },
  { points: 7500, meters: 171 * AU_M, text: 'Voyager 1, the most distant human-made object (171 AU)' },
  { points: 7967, meters: 0.16 * LY_M, text: 'The Oort cloud, the Sun last and loosest grip (0.16 ly)' },
  { points: 8484, meters: 4.24 * LY_M, text: 'Proxima Centauri, the nearest star to the Sun (4.24 ly)' },
  { points: 8497, meters: 4.37 * LY_M, text: 'Alpha Centauri, nearest sunlike star system (4.37 ly)' },
  { points: 8815, meters: 8.6 * LY_M, text: 'Sirius, the brightest star in the night sky (8.6 ly)' },
  { points: 9376, meters: 444 * LY_M, text: 'The Pleiades, a cluster of young blue stars (444 ly)' },
  { points: 9830, meters: 550 * LY_M, text: 'Betelgeuse, a red supergiant near the end of its life (550 ly)' },
  { points: 10347, meters: 1344 * LY_M, text: 'The Orion Nebula, where new stars are born (1,344 ly)' },
  { points: 10895, meters: 6500 * LY_M, text: 'The Pillars of Creation, inside the Eagle Nebula (6,500 ly)' },
  { points: 11937, meters: 26700 * LY_M, text: 'Sagittarius A*, the Milky Way black hole (26,700 ly)' },
  { points: 13060, meters: 100000 * LY_M, text: 'The Milky Way, about 100,000 light years across' },
  { points: 13620, meters: 160000 * LY_M, text: 'The Large Magellanic Cloud, a satellite galaxy (160,000 ly)' },
  { points: 14200, meters: 2_500_000 * LY_M, text: 'Andromeda, the nearest large galaxy (2.5M ly)' },
  { points: 14800, meters: 54_000_000 * LY_M, text: 'The Virgo Cluster, thousands of galaxies (54M ly)' },
  { points: 15999, meters: 46_000_000_000 * LY_M, text: 'The cosmic microwave background, oldest light (46B ly)' },
  { points: 16000, meters: 46_500_000_000 * LY_M, text: 'The edge of the observable universe (46.5B ly)' },
  { points: 17000, meters: 62_000_000_000 * LY_M, text: 'The farthest Earth will ever see (62B ly)' },
  { points: 35500, log10Ly: 100, text: 'A googol light years, 1 followed by 100 zeros' },
]);

const ANCHORS = [
  [0, 0],
  [16, 2],
  [132, 62],
  [156, 116],
  [230, 828],
  [273, 1500],
  [276, 1548],
  [380, 4810],
  [412, 6000],
  [440, 7063],
  [452, 7513],
  [514, 8849],
  [617, 11000],
  [654, 12000],
  [700, 14000],
  ...ALTITUDE_FACTS.filter(f => f.points > 700 && f.meters).map(f => [f.points, f.meters]),
];

const LAST_METER_POINTS = 17000;
const LAST_METER_LOG10_LY = Math.log10(62_000_000_000);
const GOOGOL_POINTS = 35500;

export function altitudeForScore(score) {
  const s = Math.max(0, Number(score) || 0);
  if (s === 0) return 0;
  if (s <= LAST_METER_POINTS) {
    for (let i = 1; i < ANCHORS.length; i++) {
      const [p1, m1] = ANCHORS[i];
      if (s <= p1) {
        const [p0, m0] = ANCHORS[i - 1];
        const t = (s - p0) / (p1 - p0);
        if (m0 >= 1000 && m1 / m0 > 4) {
          return Math.round(Math.exp(Math.log(m0) + (Math.log(m1) - Math.log(m0)) * t));
        }
        return Math.round(m0 + (m1 - m0) * t);
      }
    }
  }
  return Infinity;
}

export function log10LightYearsForScore(score) {
  const s = Math.max(0, Number(score) || 0);
  if (s <= LAST_METER_POINTS) {
    const m = altitudeForScore(s);
    return m > 0 ? Math.log10(m / LY_M) : -Infinity;
  }
  if (s <= GOOGOL_POINTS) {
    const t = (s - LAST_METER_POINTS) / (GOOGOL_POINTS - LAST_METER_POINTS);
    return LAST_METER_LOG10_LY + (100 - LAST_METER_LOG10_LY) * t;
  }
  return 100 + (s - GOOGOL_POINTS) / 1000;
}

export function formatAltitude(score) {
  const s = Math.max(0, Number(score) || 0);
  if (s > LAST_METER_POINTS) {
    const exp = log10LightYearsForScore(s);
    if (exp >= 100) return `10^${Math.floor(exp)} ly`;
    const mantissa = Math.pow(10, exp - Math.floor(exp));
    return `${mantissa.toFixed(1)}e${Math.floor(exp)} ly`;
  }
  const m = altitudeForScore(s);
  if (m < 10_000) return `${m.toLocaleString('en-US')}m`;
  if (m < 1_000_000 * KM) {
    const km = m / KM;
    if (km < 100) return `${km % 1 === 0 ? km.toFixed(0) : km.toFixed(1)} km`;
    return `${Math.round(km).toLocaleString('en-US')} km`;
  }
  if (m < 0.4 * AU_M) {
    return `${(m / (1_000_000 * KM)).toFixed(1)}M km`;
  }
  if (m < 0.1 * LY_M) {
    const au = m / AU_M;
    return `${au < 10 ? au.toFixed(1) : Math.round(au).toLocaleString('en-US')} AU`;
  }
  const ly = m / LY_M;
  if (ly < 10) return `${ly.toFixed(2)} ly`;
  if (ly < 1_000_000) return `${Math.round(ly).toLocaleString('en-US')} ly`;
  if (ly < 1_000_000_000) return `${(ly / 1_000_000).toFixed(1)}M ly`;
  return `${(ly / 1_000_000_000).toFixed(1)}B ly`;
}

export function factsPassed(prevScore, nextScore) {
  if (nextScore <= prevScore) return [];
  return ALTITUDE_FACTS.filter(f => f.points > prevScore && f.points <= nextScore);
}
