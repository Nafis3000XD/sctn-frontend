const topics: { match: RegExp; en: string; bn: string }[] = [
  {
    match: /\b(permission|permissions|consent|grant access|revoke access|remove access)\b|অনুমতি|সম্মতি/u,
    en: 'Open Permissions to respond to access requests. You can select an access duration and remove an active permission later.',
    bn: 'অ্যাক্সেসের অনুরোধ দেখতে অনুমতি পাতা খুলুন। অনুমোদনের সময়সীমা বেছে নিতে বা পরে সক্রিয় অনুমতি বাতিল করতে পারেন।',
  },
  {
    match: /\b(upload|download|my documents|view documents|file type)\b|আপলোড|নথি|দলিল/u,
    en: 'Open Documents to see files you have submitted or to upload a new one. Use the correction form if the file is evidence for a specific correction.',
    bn: 'জমা দেওয়া নথি দেখতে বা নতুন নথি আপলোড করতে নথি পাতা খুলুন। সংশোধনের প্রমাণ সংশোধন ফর্মে যোগ করুন।',
  },
  {
    match: /\b(review process|who (?:reviews|approves)|how long|review time|reviewer)\b|কত সময়|কে পর্যালোচনা/u,
    en: 'An administrator reviews each correction. The review time can vary. Open My Correction Requests to see the recorded status and decision.',
    bn: 'একজন প্রশাসক প্রতিটি সংশোধন পর্যালোচনা করেন। কত সময় লাগবে তা নির্দিষ্ট নয়। অবস্থা ও সিদ্ধান্ত দেখতে আমার সংশোধন অনুরোধ খুলুন।',
  },
  {
    match: /\b(mobile|light mode|dark mode|theme|language|bangla|bengali)\b|বাংলা(?:\s|[?!।]|$)|ভাষা/u,
    en: 'Use the theme and language controls in the top bar. On a phone, the icons along the left edge open the same sections as the desktop menu.',
    bn: 'উপরের বার থেকে থিম ও ভাষা বদলাতে পারেন। ফোনে বাম পাশের আইকনগুলো দিয়ে বিভিন্ন বিভাগ খুলুন।',
  },
  {
    match: /\b(notification|notifications|alerts)\b|বিজ্ঞপ্তি/u,
    en: 'Use the bell in the top bar or the Notifications page to see recent activity. Open a notification to navigate to its related screen.',
    bn: 'সাম্প্রতিক কার্যকলাপ দেখতে ওপরের ঘণ্টা বা বিজ্ঞপ্তি পাতা খুলুন। বিজ্ঞপ্তি খুললে সংশ্লিষ্ট পাতায় যেতে পারবেন।',
  },
  {
    match: /\bcapital of bangladesh\b|বাংলাদেশের রাজধানী/u,
    en: 'Dhaka is the capital of Bangladesh.',
    bn: 'ঢাকা বাংলাদেশের রাজধানী।',
  },
];

export function assistantQuickAnswer(message: string): string | undefined {
  const value = message.normalize('NFC').toLowerCase().trim();
  const bangla = /[\u0980-\u09ff]/u.test(value);
  if (/^(hello|hi|hey|good (?:morning|afternoon|evening))[!. ]*$|^(হ্যালো|সালাম|আসসালামু আলাইকুম)[!। ]*$/u.test(value)) {
    return bangla ? 'স্বাগতম! এসসিটিএন সম্পর্কে কী জানতে চান?' : 'Hello! What would you like to know about SCTN?';
  }
  if (/^(thanks|thank you|many thanks)[!. ]*$|^ধন্যবাদ[!। ]*$/u.test(value)) {
    return bangla ? 'স্বাগতম! আরও কোনো প্রশ্ন থাকলে বলুন।' : 'You’re welcome. Ask me another question any time.';
  }
  const calculation = value.match(/^(?:what is |calculate )?(-?\d{1,5}(?:\.\d{1,4})?)\s*([+×x*÷/-])\s*(-?\d{1,5}(?:\.\d{1,4})?)\s*[?=]?$/);
  if (calculation) {
    const [, left, operator, right] = calculation;
    const a = Number(left);
    const b = Number(right);
    switch (operator) {
      case '+': return String(Number((a + b).toPrecision(12)));
      case '-': return String(Number((a - b).toPrecision(12)));
      case '×':
      case 'x':
      case '*': return String(Number((a * b).toPrecision(12)));
      default: return b === 0 ? 'Division by zero is undefined.' : String(Number((a / b).toPrecision(12)));
    }
  }
  const topic = topics.find(item => item.match.test(value));
  return topic && (bangla ? topic.bn : topic.en);
}

