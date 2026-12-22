// Made-up people, homes and phone numbers for the preview.
export function seed() {
  // family: name, church, phone, tools, status, team, members [first, size], what they typed
  const H = [
    ['Bennett', 'Trinity', '0111', { mower: 1, blower: 1, edger: 1, whacker: 1 }, 'confirmed', 't1', [['Grace', 'M'], ['Tom', 'XL'], ['Ellie', 'S']]],
    ['Alvarez', 'Crosswalk', '0112', { hedge: 1, rake: 2 }, 'confirmed', 't1', [['Marco', 'L'], ['Sofia', 'M']], '2 rakes'],
    ['Kim', 'Miracle City', '0114', { mower: 1, blower: 1 }, 'listed', 't1', [['Daniel', 'L'], ['Hana', 'S'], ['Joel', 'M'], ['Mia', 'S']]],
    ['Whitfield', 'Trinity', '0113', {}, 'listed', 't1', [['Dana', 'Has shirt']]],
    ['Novak', 'Trinity', '0116', { washer: 1, ladder: 1 }, 'confirmed', 't2', [['Peter', '2XL'], ['Lena', 'M']]],
    ['Sanders', 'Crosswalk', '0117', { hedge: 1, shovel: 1 }, 'listed', 't2', [['Kevin', 'L'], ['Joy', 'Has shirt']], 'shovel'],
    ['Price', 'Other', '0115', { loppers: 1, hedge: 1 }, 'listed', 't2', [['Andre', 'XL']], 'loppers'],
    ['Ortiz', 'Trinity', '0118', { whacker: 1, blower: 1, edger: 1 }, 'confirmed', 't3', [['Luis', 'L'], ['Carmen', 'Has shirt'], ['Nico', 'S']]],
    ['Fields', 'Miracle City', '0119', { ladder: 1, shovel: 2, rake: 1 }, 'listed', 't3', [['Sam', 'M']], '2 shovels, rake'],
    ['Hughes', 'Trinity', '0120', {}, 'listed', 't3', [['Beth', 'L'], ['Carl', 'XL']]],
    ['Dawson', 'Trinity', '0121', { chainsaw: 2, ladder: 1, loppers: 1, trailer: 1 }, 'confirmed', 'tf', [['Eric', 'XL'], ['Cole', 'L']], 'loppers, trailer'],
    ['Reed', 'Crosswalk', '0122', { chainsaw: 1, loppers: 1 }, 'listed', 'tf', [['Nate', 'L']], 'loppers'],
    ['Miller', 'Crosswalk', '0123', {}, 'confirmed', 'tl', [['Joan', 'Has shirt'], ['Bill', 'Has shirt']], 'food prep'],
    ['Nguyen', 'Trinity', '0124', { mower: 1, edger: 1, whacker: 1, rake: 2 }, 'listed', null, [['Paul', 'M'], ['Amy', 'S'], ['Tess', 'S']], '2 rakes'],
    ['Brooks', 'Other', '0125', { trailer: 1, shovel: 1 }, 'listed', null, [['Caleb', '2XL']], 'trailer, shovel'],
    ['Shaw', 'Miracle City', '0126', {}, 'listed', null, [['Rita', 'Not given'], ['Omar', 'Not given']]],
    ['Foster', 'Crosswalk', '0127', { hedge: 1 }, 'listed', null, [['Jen', 'M']]],
  ];
  const homes = [
    { id: 'h1', name: 'Mrs. Alma Reyes', addr: '118 Heron Walk', phone: '(321) 555-0141', yes: true, lunch: true, team: 't1', stop: 1, float: null, jobs: ['mow', 'hedges'], adj: {}, note: 'Hard of hearing, so use the side door and knock loudly. She has a friendly dog named Biscuit.', want: 'The front yard is waist high. She would love to see out of her front window again.', pics: ['a1.jpg', 'a2.jpg'] },
    { id: 'h2', name: 'Mr. Walter Boone', addr: '2204 Pelican Row', phone: '(321) 555-0142', yes: true, lunch: true, team: 't1', stop: 2, float: 'tf', jobs: ['limbs', 'haul'], adj: {}, note: 'Park on the street. The gate code is on his phone, so call when you pull up.', want: 'A big limb came down on the front lawn and he can’t move it.', pics: ['b1.jpg'] },
    { id: 'h3', name: 'Denise Carter', addr: '77 Citrus Bend', phone: '(321) 555-0143', yes: true, lunch: false, team: 't2', stop: 1, float: null, jobs: ['wash', 'hedges'], adj: {}, note: 'Outside water is on the left side of the house. She works until 9, so start in the back.', want: 'Wash the driveway and cut back the hedge along the fence.', pics: ['c1.jpg', 'c2.jpg'] },
    { id: 'h4', name: 'Mr. and Mrs. Okafor', addr: '930 Lantern Street', phone: '(321) 555-0144', yes: false, lunch: false, team: 't2', stop: 2, float: null, jobs: ['haul', 'mow'], adj: {}, note: '', want: 'Clear the pile by the driveway, then mow.', pics: ['d1.jpg'] },
    { id: 'h5', name: 'Miss Ruth Haines', addr: '415 Sandpiper Court', phone: '(321) 555-0145', yes: true, lunch: true, team: 't3', stop: 1, float: null, jobs: ['gutters', 'mow'], adj: {}, note: 'She will have coffee on. Take a few minutes and sit with her.', want: 'Plants are growing in the gutters.', pics: ['e1.jpg'] },
    { id: 'h6', name: 'Marsh Road garden', addr: '1200 Marsh Road', phone: '(321) 555-0146', yes: true, lunch: false, team: 't3', stop: 2, float: null, jobs: ['beds'], adj: {}, note: 'Ask for Leo, who runs the garden. Lumber will already be there.', want: 'Two raised beds to finish and fill with soil.', pics: ['e2.jpg'] },
  ];
  const S = {
    event: { id: 'demo', name: 'Serve Day', date: '2027-01-23', place: 'Trinity', meet: '8 AM', lunch: 'noon', stop1: '8:30 to 10:00', stop2: '10:15 to 11:45', spots: 50, pcoId: '1', pulledAt: new Date().toISOString(), fileAt: new Date().toISOString(), erasedAt: null },
    hh: [], people: [], photos: [], loans: [], buy: [], codes: [],
    teams: [
      { id: 't1', name: 'Team 1', kind: 'house' }, { id: 't2', name: 'Team 2', kind: 'house' }, { id: 't3', name: 'Team 3', kind: 'house' },
      { id: 'tf', name: 'Tree crew', kind: 'float' }, { id: 'tl', name: 'Lunch', kind: 'lunch' },
    ].map((t, i) => ({ ...t, leader: null, sort: i + 1 })),
    homes: homes.map((h, i) => {
      const rest = { ...h };
      delete rest.pics;
      return { ...rest, saw: null, done: false, requestId: null, sort: i + 1 };
    }),
  };
  homes.forEach((h) => h.pics.forEach((path) => S.photos.push({ id: `ph-${path}`, home: h.id, path, sort: S.photos.length + 1 })));
  H.forEach(([name, church, ph, tools, status, team, people, other = ''], i) => {
    const id = `f${i + 1}`;
    S.hh.push({ id, name, church, phone: `(321) 555-${ph}`, email: '', tools, other, confirmed: status === 'confirmed', answers: true, raw: '', pcoId: `r${i + 1}` });
    people.forEach(([first, size], j) => S.people.push({ id: `${id}p${j}`, hh: id, first, last: name, size, sizeRaw: '', team, here: false, away: false, pcoId: `a${i + 1}-${j}`, sort: S.people.length + 1 }));
  });
  S.hh.sort((a, b) => a.name.localeCompare(b.name));
  const lead = (tid, name, code) => {
    const p = S.people.find((x) => `${x.first} ${x.last}` === name);
    S.teams.find((t) => t.id === tid).leader = p.id;
    S.codes.push({ id: `c-${tid}`, team: tid, leader: p.id, code });
  };
  lead('t1', 'Marco Alvarez', '482915'); lead('t2', 'Peter Novak', '730264'); lead('tf', 'Eric Dawson', '158637'); lead('tl', 'Joan Miller', '946021');
  S.homes[1].saw = S.teams.find((t) => t.id === 'tf').leader;
  return S;
}
