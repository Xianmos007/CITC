// =====================================================================
// Answers to the sign-up questions, read from Planning Center People lists.
//
// Planning Center's API doesn't hand over what people answered on a
// sign-up. A People list can be built on an answer, though ("named
// attendee for ... with an answer to T-shirt size is M"), and the API does
// say who is on a list. So there is one list per answer, named exactly:
//
//   Serve Day Jan 2027: size M
//   Serve Day Jan 2027: tool Lawn mower
//   Serve Day Jan 2027: church Trinity
//   Serve Day Jan 2027: wrote rake        (typed under "any other tools")
//   Serve Day Jan 2027: wrote anything
//
// Month and year come from the event's date, so last season's lists are
// never read for the next one. A kind (size, tool, church, wrote) only
// counts when every list for it is there.
//
// Plain JavaScript with no Deno or browser parts, so it can be tested.
// =====================================================================

export const LISTS = {
  size: { S: 'S', M: 'M', L: 'L', XL: 'XL', '2XL': '2XL', '3XL': '3XL', 'Already have one': 'I already have one' },
  tool: {
    'Lawn mower': 'mower', 'Leaf blower': 'blower', Edger: 'edger', 'Weed whacker': 'whacker',
    Chainsaw: 'chainsaw', 'Hedge clippers': 'hedge', 'Pressure washer': 'washer', Ladder: 'ladder',
  },
  church: { Trinity: 'Trinity', Crosswalk: 'Crosswalk', Redeemer: 'Redeemer', 'Miracle City': 'Miracle City', Other: 'Other' },
  wrote: { anything: 'anything', rake: 'rake', shovel: 'shovel', loppers: 'loppers', trailer: 'trailer' },
};
const KINDS = Object.keys(LISTS);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2027-01-23' -> 'Serve Day Jan 2027: ' */
export function prefix(eventDate) {
  const [y, m] = String(eventDate).split('-');
  return `Serve Day ${MONTHS[Number(m) - 1]} ${y}: `;
}

const plain = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Which of Planning Center's lists are ours, and which kinds are complete. */
export function findLists(lists, eventDate) {
  const start = plain(prefix(eventDate));
  const byName = new Map(lists.map((l) => [plain(l.attributes.name), l]));
  const found = {}, missing = [];
  KINDS.forEach((kind) => {
    const mine = Object.entries(LISTS[kind]).map(([label, value]) => ({ label, value, list: byName.get(`${start} ${plain(`${kind} ${label}`)}`) }));
    const gone = mine.filter((x) => !x.list);
    if (!gone.length) found[kind] = mine;
    else if (gone.length < mine.length) missing.push(...gone.map((x) => `${kind} ${x.label}`));
  });
  return { found, missing };
}

const time = (l) => Date.parse(l?.attributes?.refreshed_at || '') || 0;
const FRESH = 5 * 60e3; // a list refreshed in the last five minutes will do
const MARGIN = 60e3;    // someone who signed up as it was refreshing might be missing

/**
 * Refreshes our lists, reads who is on them, and returns
 * { on, missing, of(attendee) } where of() gives one attendee's answers:
 * { size, church, tools, wrote, knows: { size, church, tools } }.
 *
 * get(path) reads JSON from Planning Center, run(path) posts an action.
 */
export async function readAnswers({ get, run, eventDate, now = Date.now, sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), patience = 45e3 }) {
  const all = async () => {
    const out = [];
    for (let offset = 0; offset < 1000; offset += 100) {
      const page = await get(`/people/v2/lists?order=-created_at&per_page=100&offset=${offset}`);
      out.push(...page.data);
      if (page.data.length < 100) break;
    }
    return out;
  };

  let { found, missing } = findLists(await all(), eventDate);
  const flat = () => Object.values(found).flat();
  const on = flat().length > 0;
  if (!on) return { on, missing, of: () => null };

  // Ask Planning Center to refresh the ones that are old, then wait.
  const began = now();
  const old = new Map(flat().filter((x) => began - time(x.list) > FRESH).map((x) => [x.list.id, time(x.list)]));
  await inTurns([...old.keys()], (id) => run(`/people/v2/lists/${id}/run`).catch((e) => {
    console.warn('A list did not refresh', e.status || e.message);
    old.delete(id);
  }));
  const waiting = () => flat().some((x) => old.has(x.list.id) && (time(x.list) <= old.get(x.list.id) || x.list.attributes.status !== 'complete'));
  while (waiting() && now() - began < patience) {
    await sleep(2500);
    ({ found, missing } = findLists(await all(), eventDate));
  }

  const onList = new Map();
  await inTurns(flat(), async ({ list }) => {
    const ids = new Set();
    for (let offset = 0; offset < 5000; offset += 100) {
      const page = await get(`/people/v2/lists/${list.id}/people?per_page=100&offset=${offset}`);
      page.data.forEach((p) => ids.add(p.id));
      if (page.data.length < 100) break;
    }
    onList.set(list.id, ids);
  });

  // What a kind of list can't know: anyone who signed up after its refresh.
  const asOf = Object.fromEntries(KINDS.map((k) => [k, found[k] ? Math.min(...found[k].map((x) => (x.list.attributes.status === 'complete' ? time(x.list) : 0))) : 0]));
  const of = ({ person, created }) => {
    const knew = (kind) => Boolean(person) && Date.parse(created) + MARGIN <= asOf[kind];
    const hits = (kind) => (knew(kind) ? found[kind].filter((x) => onList.get(x.list.id).has(person)).map((x) => x.value) : []);
    return {
      size: hits('size')[0] || '',
      church: hits('church')[0] || '',
      tools: hits('tool').sort(),
      wrote: hits('wrote').sort(),
      knows: { size: knew('size'), church: knew('church'), tools: knew('tool') && knew('wrote') },
    };
  };
  return { on, missing, of };
}

// Five at a time, to stay under Planning Center's limit.
async function inTurns(items, fn) {
  for (let i = 0; i < items.length; i += 5) await Promise.all(items.slice(i, i + 5).map(fn));
}
