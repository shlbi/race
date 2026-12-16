// WorldEndurance race journal. Each story links to editions in the bundled race catalog.
const journalStories = [
  {
    title: 'One start line, three countries',
    image: 'trail0', topic: 'Trail', races: [16, 15],
    paragraphs: [
      'Where do you book the first night of a race in Chamonix? For the CCC, start by looking on the other side of Mont Blanc. The race begins in Courmayeur, Italy. The French town drawing everyone to the festival is on the far end of your run.',
      'Trace the line between the two towns and you’ll find a third country in the middle. The mountain trails of this 100K-category race take runners through Switzerland on the way to France. That makes the route a very different journey from the one your luggage needs to make.',
      'There are two dates to keep straight, too. The 2027 festival begins on August 22. The CCC has its own start on August 25. Put both towns in your travel plan and check the race’s transport and bag arrangements before choosing where to sleep.'
    ]
  },
  {
    title: 'How to pick a marathon when the whole world is on your list',
    image: 'gold', topic: 'Road', races: [77, 125, 130, 231, 244],
    paragraphs: [
      'Put five cities on a blank calendar. Start with Tokyo on March 7. Add Boston on April 19 and London on April 25. Now turn a few pages and mark Berlin on September 26 and Chicago on October 10.',
      'A pattern jumps out of the 2027 calendar. Boston and London sit just six days apart. Berlin and Chicago are two weeks apart. If April is already crowded at home, two of your five choices might vanish in a single stroke.',
      'Try working backward from the day after each race. Where will you wake up? Who needs to get to work? How long is the journey home? A Monday flight can settle a debate that weeks of comparing finish lines couldn’t.',
      'Keep a separate column for entry. A published race day tells you when to be there. Check each organizer’s entry route and deadlines before paying for travel.'
    ]
  },
  {
    title: 'Twenty-two hours between 5Ks in Charlotte',
    image: 'road10', topic: 'Road', races: [1, 2],
    paragraphs: [
      'You can run the last afternoon of 2026 and still have the evening free. Charlotte’s NOON Year’s Eve 5K starts at midday on December 31, on the trails of McAlpine Creek Park.',
      'For a different view of the city, set an alarm for January 1. The New Year’s Day 5K starts at 10 a.m. on the UNC Charlotte campus, heads out onto Toby Creek Greenway and turns back toward the start.',
      'Between the two starts there are just 22 hours. Choose the trail for a long lunch with friends afterward, or meet on campus to start a new tradition. If your group splits the vote, put the park and the campus in two separate calendar invitations.'
    ]
  },
  {
    title: 'What 73 kilometers in Chianti feel like on paper',
    image: 'chianti', topic: 'Trail', races: [306, 307],
    paragraphs: [
      'In Radda in Chianti, the number to write next to 73 kilometers is 3,000 meters. That’s the total climbing on the Chianti Ultra Trail, which starts at 7 a.m. on March 20, 2027.',
      'Spread that ascent evenly over the vineyard tracks and it comes to roughly 41 meters of climbing per kilometer. A useful comparison, with one catch. The average can’t tell you whether the biggest climb comes while your shoes are clean or hours into the day.',
      'Consider the MUT 100 in George, South Africa. The headline is 100 kilometers, but the detail worth circling is the rocky ground in the Outeniqua Mountains above the Garden Route. When comparing the two, put the elevation profiles side by side and look at the surface beneath the longest descents.'
    ]
  },
  {
    title: 'A spectator’s July from Edinburgh to London',
    image: 'cycle6', topic: 'Cycling', races: [18, 19],
    paragraphs: [
      'Two Grand Départs bookend July 2027 in Britain. The Tour de France sets off from Edinburgh on July 2. By the time the race finishes in France on July 25, there are five days left before the next British start.',
      'That second opening belongs to the Tour de France Femmes. Its three British stages run from July 30 to August 1, starting in Leeds and taking in northern England before a stage in London.',
      'Pick your spot by the part of the day you want to see. For the rituals before the flag drops, build a visit around a starting city. For a roadside view, wait for the detailed stage timetable and choose a stretch you can reach on foot.'
    ]
  },
  {
    title: 'January on the trails around Charlotte',
    image: 'alpine4', topic: 'Trail', races: [3, 4, 5],
    paragraphs: [
      'The first clue is underfoot. Rocky Road begins on the pavement of Whitewater Center Parkway before the course slips onto the trails. On January 9, runners can take that turn on a 5K, 10K or half marathon.',
      'One week later the setting shifts to Cane Creek Park in Waxhaw. Read the distance menu twice. The Charlotte Running Company Trail Race offers four, nine and thirteen miles. A friend looking for a short outing and another building a long weekend run can share the drive.',
      'Back at the Whitewater Center on January 30, it’s the finish that sets the day apart. The Frigid Trail Race sends the 10K out before the 5K, with a polar plunge to follow. Leave room in your bag for a towel.'
    ]
  },
  {
    title: 'Three cities seen from the water',
    image: 'swim7', topic: 'Triathlon', races: [304, 17, 305],
    paragraphs: [
      'In Yokohama, start with a pin at Yamashita Park. The T50 World Championship on May 15, 2027, puts the port and the urban waterfront at the center of the day. It’s a useful landmark for anyone meeting friends after the race.',
      'In Hamburg, start with a date. The World Triathlon Championship Finals stretch across five days in September, with elite, para and age-group athletes in the city center. Find your athlete’s category on the program before deciding which day to travel.',
      'For a longer single-day event, look to the North Carolina coast. Wilmington hosts IRONMAN 70.3 North Carolina on October 16. Map your meeting point around the finish and agree where to wait if you miss each other.'
    ]
  },
  {
    title: 'Fifty miles or 50K? Read the fine print in North Carolina',
    image: 'trail8', topic: 'Trail', races: [12, 13],
    paragraphs: [
      'At the Whitewater Center in Charlotte, two runners can sign up for a “fifty” and finish about 19 miles apart. The WC-50 offers both 50 kilometers and 50 miles on repeated loops of the trail system.',
      'Picture the difference in laps. Each return brings you back to familiar ground and a chance to reckon with how much is left. Before the October 2 race, check the loop count for your own distance and write it somewhere you can see it.',
      'Raleigh offers a different pairing in April. At the Umstead 100, both distances are in miles. There’s a 50-mile option alongside the 100-mile event, which has a 30-hour limit. Give anyone coming to watch the full distance name as well as the race title.'
    ]
  }
];
const journalTopics = ['All articles', 'Road', 'Trail', 'Cycling', 'Triathlon'];
const journalMark = '<svg aria-hidden="true" viewBox="0 0 46 30"><path d="M1 5h7l3 15L21 5h6l3 15 9-15h7L32 27h-7l-3-14-9 14H5Z" fill="currentColor"/></svg>';

// Pair the topic name with a color-coded mark over each cover.
function journalTag(topic) {
  return '<span class="jrTag"><span class="jrStamp jr' + topic + '">' + journalMark + '</span>' + esc(topic) + '</span>';
}

// Use a single button so the complete card is a keyboard and touch target.
function journalCard(id) {
  const post = journalStories[id];
  const cover = '<span class="jrFrame"><img alt="" loading="lazy" decoding="async" src="' + src(post.image) + '">' + journalTag(post.topic) + '</span>';
  const style = id === 1 || id === 6 ? ' jrBleed' : '';
  return btn('blogPost:' + id, cover + '<span class="jrHeadline">' + esc(post.title) + '</span>', 'jrCard jrCard' + id + style);
}

// Reflow filtered stories without reserving empty slots in the editorial grid.
function journalCards(topic = 0) {
  let html = '';
  for (const [id, story] of journalStories.entries()) {
    if (topic === 0 || story.topic === journalTopics[topic]) html += journalCard(id);
  }
  return html;
}

// Fit the journal preview inside the home page’s stacking paper section.
function blogGrid() {
  return '<div class="jrPort"><div class="jrHeading"><h2>Race journal</h2>' +
    btn('blog', 'All articles' + icon('chevron-right', 16), 'jrAll') + '</div>' +
    '<div class="jrMosaic">' + journalCards() + '</div></div>';
}

// Render the complete archive and let the browser keep focus on the active filter.
function blogView() {
  let tabs = '';
  for (const [index, name] of journalTopics.entries()) {
    tabs += btn('blogTab:' + index, esc(name), 'jrTab', '', 'aria-pressed="' + (index === 0) + '"');
  }
  root.innerHTML = '<section class="jrPort jrArchive"><h1>Race journal</h1>' +
    '<div class="jrTabs" role="group" aria-label="Filter articles">' + tabs + '</div>' +
    '<div class="jrMosaic" id="jrResults" aria-live="polite">' + journalCards() + '</div></section>' + foot();
}

// Point to the actual event sheet for dates, distances, saving and organizer links.
function journalRelated(id) {
  const race = catalog[id];
  const label = '<span><strong>' + esc(race.title) + '</strong><small>' + esc(race.city) + ' · ' + esc(longDate(race)) + '</small></span>';
  return btn('detail:' + id, label + icon('chevron-right', 18), 'jrRace');
}

// Read a story without losing the visitor’s position in the archive or home page.
function journalRead(id) {
  const post = journalStories[id];
  if (!post) return;
  const next = (id + 1) % journalStories.length;
  let paragraphs = '', races = '';
  for (const text of post.paragraphs) paragraphs += '<p>' + esc(text) + '</p>';
  for (const race of post.races) races += journalRelated(race);
  const advance = btn('blogPost:' + next, '<span><small>Read next</small><strong>' +
    esc(journalStories[next].title) + '</strong></span>' + icon('chevron-right', 20), 'jrRace jrNext');
  showDialog('jrReader', '<article data-story="'+id+'"><div class="jrFrame"><img alt="" src="' + src(post.image) + '">' +
    journalTag(post.topic) + '</div><div class="jrText"><h2>' + esc(post.title) + '</h2>' +
    paragraphs + '<h3>In this story</h3>' + races + advance + '</div></article>', post.title);
  document.querySelector('dialog.jrReader .close')?.focus({ preventScroll: true });
}

// Handle clicks from the shared router and update the grid in place.
function blogAction(key, value, node) {
  const id = Number(value);
  if (key === 'blogPost') return journalRead(id);
  const grid = document.getElementById('jrResults');
  if (key !== 'blogTab' || !journalTopics[id] || !grid) return;
  for (const tab of root.querySelectorAll('.jrTab')) tab.setAttribute('aria-pressed', String(tab === node));
  grid.classList.toggle('jrFiltered', id !== 0);
  grid.innerHTML = journalCards(id);
}
