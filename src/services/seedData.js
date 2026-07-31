const VOCAB_WORDS = [
  { word: "Exacerbate", pos: "verb", meaning: "To make a problem, bad situation, or negative feeling worse.", examples: ["Delays in relief supplies exacerbated the suffering of flood victims in the hill districts.", "Analysts warned that another rate hike could exacerbate the slowdown in private investment.", "Skipping warm-up exercises can exacerbate a minor muscle strain into a serious injury."] },
  { word: "Circumvent", pos: "verb", meaning: "To find a way around an obstacle, rule, or difficulty, often cleverly.", examples: ["The company was accused of circumventing import regulations by rerouting shipments through a third country.", "Some candidates tried to circumvent the exam's word limit by using smaller handwriting.", "The opposition claimed the ordinance was an attempt to circumvent parliamentary debate."] },
  { word: "Unprecedented", pos: "adjective", meaning: "Never having happened or existed before.", examples: ["The central bank described the currency's fall as unprecedented in the last two decades.", "The stadium saw an unprecedented turnout for the qualifying match.", "Universities reported an unprecedented number of applications this admission cycle."] },
  { word: "Corroborate", pos: "verb", meaning: "To confirm or give supporting evidence for a statement, theory, or finding.", examples: ["Independent witnesses corroborated the eyewitness account given to investigators.", "Satellite imagery corroborated the district office's report on the extent of flooding.", "The audit firm's findings corroborated the whistleblower's original complaint."] },
  { word: "Ramification", pos: "noun", meaning: "A consequence of an action or decision, especially one that is complex or unwelcome.", examples: ["Economists are still assessing the ramifications of the new tax policy on small businesses.", "The coach admitted the injury could have serious ramifications for the team's tournament chances.", "Legal experts debated the ramifications of the court's ruling on future land disputes."] },
  { word: "Pragmatic", pos: "adjective", meaning: "Dealing with problems in a sensible, practical way rather than by fixed theory or ideals.", examples: ["Officials called for a pragmatic approach to resettling families displaced by the flooding.", "The startup took a pragmatic view, prioritising cash flow over rapid expansion.", "Her pragmatic answer to the panel's question impressed the interview board."] },
  { word: "Vindicate", pos: "verb", meaning: "To clear someone of blame or suspicion, or to prove a claim or decision was justified.", examples: ["The audit ultimately vindicated the bank's handling of the disputed loan accounts.", "Years later, the discarded research paper was vindicated by new laboratory results.", "The manager felt vindicated when the risky strategy delivered record quarterly profits."] },
  { word: "Meticulous", pos: "adjective", meaning: "Showing great attention to detail; very careful and precise.", examples: ["The report was the result of meticulous research into the district's rainfall patterns.", "Her meticulous preparation for the viva left the examiners with few follow-up questions.", "The chef's meticulous plating has become the restaurant's signature."] },
  { word: "Contentious", pos: "adjective", meaning: "Likely to cause an argument; controversial.", examples: ["The land-acquisition clause remains the most contentious part of the bill.", "Selection for the national squad has always been a contentious issue among fans.", "The panel avoided the contentious question of budget cuts until the final session."] },
  { word: "Deteriorate", pos: "verb", meaning: "To become progressively worse.", examples: ["Relations between the two neighbouring countries deteriorated after the border incident.", "Doctors said the patient's condition began to deteriorate overnight.", "The road surface deteriorated rapidly after the second week of heavy rain."] },
  { word: "Feasible", pos: "adjective", meaning: "Possible to do easily or conveniently.", examples: ["Engineers confirmed the elevated expressway was technically feasible within the budget.", "It isn't feasible to finish the audit before the weekend deadline.", "A four-day work week may not be feasible for every industry."] },
  { word: "Impartial", pos: "adjective", meaning: "Treating all sides equally; not favouring one over another.", examples: ["The election commission promised an impartial investigation into the complaints.", "Referees are expected to remain impartial regardless of the crowd's reaction.", "An impartial panel of judges reviewed the disputed scores."] },
  { word: "Precarious", pos: "adjective", meaning: "Not securely held or in position; dangerously likely to fail or collapse.", examples: ["The family's precarious financial situation worsened after the factory closure.", "Rescue workers described the building's precarious structure after the landslide.", "His position on the team looked precarious following two poor performances."] },
  { word: "Substantiate", pos: "verb", meaning: "To provide evidence to support or prove a claim.", examples: ["The journalist could not substantiate the allegations before publication.", "Bank statements were used to substantiate the company's revenue claims.", "Witness testimony helped substantiate the victim's account of events."] },
  { word: "Volatile", pos: "adjective", meaning: "Liable to change rapidly and unpredictably, especially for the worse.", examples: ["Global oil prices remained volatile throughout the quarter.", "The situation at the border stayed volatile despite the ceasefire announcement.", "Currency markets turned volatile after the central bank's surprise statement."] },
];

const LINKING_WORDS = [
  { word: "Notwithstanding", use: "Despite / in spite of", examples: ["Notwithstanding the heavy rain, the exam centres remained open.", "Notwithstanding strong export figures, the trade deficit widened last quarter.", "The project continued notwithstanding objections from local residents."] },
  { word: "Insofar as", use: "To the extent that", examples: ["The policy is effective insofar as it addresses urban flooding, but rural areas remain exposed.", "The contract is valid insofar as both parties have signed the annexed schedule.", "His argument holds insofar as demand stays constant, which is unlikely this quarter."] },
  { word: "Thereby", use: "By that means / as a result", examples: ["The bank raised its reserve ratio, thereby tightening liquidity in the market.", "The board approved the merger, thereby ending months of speculation.", "She completed the certification early, thereby qualifying for the internal transfer."] },
  { word: "Hitherto", use: "Until now / up to this point", examples: ["The remote upazila had hitherto been cut off from the national grid.", "Hitherto unpublished data suggests the outbreak began weeks earlier than reported.", "The clause had hitherto gone unnoticed by both negotiating teams."] },
  { word: "Conversely", use: "On the other hand / in contrast", examples: ["Exports rose sharply; conversely, imports fell for the third straight month.", "Urban unemployment eased slightly; conversely, rural joblessness ticked upward.", "The visiting team's defence held firm; conversely, their attack created almost nothing."] },
  { word: "In light of", use: "Considering / because of", examples: ["In light of the flood forecast, authorities pre-positioned emergency supplies.", "In light of recent leaks, the company revised its data-security policy.", "In light of her strong portfolio, the panel waived the written test."] },
  { word: "Albeit", use: "Although / even though", examples: ["The economy grew, albeit at a slower pace than last quarter.", "The rescue operation succeeded, albeit after a tense six-hour search.", "He accepted the offer, albeit reluctantly, given the limited alternatives."] },
  { word: "Nonetheless", use: "Even so / however", examples: ["The team lost the match; nonetheless, their defence showed real improvement.", "The proposal faced criticism; nonetheless, the board approved it.", "Turnout was low; nonetheless, officials called the vote a success."] },
  { word: "Whereas", use: "In contrast to the fact that", examples: ["Exports rose in the garment sector, whereas leather goods saw a decline.", "The northern districts received heavy rainfall, whereas the south stayed dry.", "Some candidates focused on essay questions, whereas others prioritised the MCQs."] },
  { word: "Provided that", use: "On condition that", examples: ["The loan will be approved, provided that all documents are submitted on time.", "Students may retake the exam, provided that they register within a week.", "The project can proceed, provided that environmental clearance is granted."] },
];

const GK_FACTS = [
  { category: "national", heading: "Bangladesh's 2026 General Election Concludes", text: "The general election and constitutional referendum were held on 12 February 2026.", link: "https://en.wikipedia.org/wiki/Yunus_ministry", daysAgo: 0 },
  { category: "national", heading: "Tarique Rahman Sworn In as Prime Minister", text: "He took the oath of office on 17 February 2026, following the BNP-led alliance's election win.", link: "https://en.wikipedia.org/wiki/Yunus_ministry", daysAgo: 1 },
  { category: "national", heading: "Muhammad Yunus's Interim Government Concludes", text: "Nobel laureate Muhammad Yunus served as Chief Adviser from August 2024 to February 2026.", link: "https://en.wikipedia.org/wiki/Muhammad_Yunus", daysAgo: 2 },
  { category: "national", heading: "Monsoon Flooding Hits Southeastern Bangladesh", text: "Heavy rain has triggered landslides and flooding in Cox's Bazar, Bandarban, and Chattogram this July.", link: "https://www.thedailystar.net/news/bangladesh/news/chattogram-reeling-under-monsoon-fury-4219531", daysAgo: 3 },
  { category: "international", heading: "UN Leadership Continues Under Guterres", text: "António Guterres remains UN Secretary-General, in the closing stretch of his second term.", link: "https://www.un.org/sg/en/content/the-week-ahead-the-united-nations", daysAgo: 0 },
  { category: "international", heading: "UN Launches Global Dialogue on AI Governance", text: "The inaugural dialogue was held in Geneva this July, created under the 2024 Global Digital Compact.", link: "https://press.un.org/en/2026/db260706.doc.htm", daysAgo: 1 },
  { category: "international", heading: "UN Releases Sustainable Development Goals Report 2026", text: "Deputy Secretary-General Amina Mohammed launched the report alongside DESA officials.", link: "https://press.un.org/en/2026/db260706.doc.htm", daysAgo: 2 },
  { category: "international", heading: "UN Holds Fifth Chiefs of Police Summit", text: "UNCOPS 2026 focused on international policing cooperation this July.", link: "https://news.un.org/en/story/2026/07/1167887", daysAgo: 3 },
];

const JOB_LISTINGS = [
  { category: "government", org: "Bangladesh Public Service Commission", title: "46th BCS — Various Cadre Posts", link: "#", daysAgoPosted: 0, daysUntilDeadline: 36 },
  { category: "government", org: "Bangladesh Public Service Commission", title: "Non-Cadre Recruitment Exam Notice", link: "#", daysAgoPosted: 4, daysUntilDeadline: 20 },
  { category: "government", org: "Bangladesh Bank", title: "Assistant Director", link: "#", daysAgoPosted: 1, daysUntilDeadline: 18 },
  { category: "government", org: "Bangladesh Bank", title: "Deputy General Manager", link: "#", daysAgoPosted: 8, daysUntilDeadline: 10 },
  { category: "government", org: "Sonali Bank PLC", title: "Senior Officer (General)", link: "#", daysAgoPosted: 5, daysUntilDeadline: 24 },
  { category: "government", org: "Directorate of Primary Education", title: "Assistant Teacher", link: "#", daysAgoPosted: 9, daysUntilDeadline: 31 },
  { category: "government", org: "Bangladesh Police", title: "Sub-Inspector", link: "#", daysAgoPosted: 12, daysUntilDeadline: 41 },
  { category: "private", org: "Grameenphone", title: "Business Analyst", link: "#", daysAgoPosted: 1, daysUntilDeadline: 20 },
  { category: "private", org: "Grameenphone", title: "Software Engineer", link: "#", daysAgoPosted: 4, daysUntilDeadline: 23 },
  { category: "private", org: "BRAC Bank", title: "Relationship Manager", link: "#", daysAgoPosted: 2, daysUntilDeadline: 15 },
  { category: "private", org: "Standard Chartered Bank", title: "Management Trainee Officer", link: "#", daysAgoPosted: 6, daysUntilDeadline: 26 },
  { category: "private", org: "Robi Axiata", title: "Marketing Executive", link: "#", daysAgoPosted: 7, daysUntilDeadline: 29 },
  { category: "private", org: "Unilever Bangladesh", title: "Graduate Trainee", link: "#", daysAgoPosted: 10, daysUntilDeadline: 38 },
];

function daysAgo(n) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}
function daysFromNow(n) {
  return new Date(Date.now() + n * 24 * 60 * 60 * 1000);
}

/**
 * Seeds vocabulary, GK facts, and job listings. Safe to call more than once —
 * skips entirely if the database already has vocabulary words, so it won't
 * create duplicates if triggered twice by accident.
 */
async function seedDatabase(prisma) {
  const existing = await prisma.vocabWord.count();
  if (existing > 0) {
    return { seeded: false, message: "Database already has content — skipped to avoid duplicates." };
  }

  for (const w of VOCAB_WORDS) {
    await prisma.vocabWord.create({
      data: { word: w.word, type: "vocab", pos: w.pos, meaning: w.meaning, examples: w.examples, lang: "en" },
    });
  }
  for (const w of LINKING_WORDS) {
    await prisma.vocabWord.create({
      data: { word: w.word, type: "linker", pos: "linker", meaning: w.use, examples: w.examples, lang: "en" },
    });
  }
  for (const f of GK_FACTS) {
    await prisma.gKFact.create({
      data: { category: f.category, heading: f.heading, text: f.text, link: f.link, lang: "en", factDate: daysAgo(f.daysAgo) },
    });
  }
  for (const j of JOB_LISTINGS) {
    await prisma.jobListing.create({
      data: {
        category: j.category,
        org: j.org,
        title: j.title,
        link: j.link,
        postedAt: daysAgo(j.daysAgoPosted),
        deadline: daysFromNow(j.daysUntilDeadline),
        lang: "en",
      },
    });
  }

  return {
    seeded: true,
    counts: { vocab: VOCAB_WORDS.length, linkers: LINKING_WORDS.length, gk: GK_FACTS.length, jobs: JOB_LISTINGS.length },
  };
}

module.exports = { seedDatabase };
