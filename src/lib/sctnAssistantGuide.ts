type GuideLink = { label: string; to: string };
type GuideReply = { text: string; links: GuideLink[] };

export function sctnGuide(message: string): GuideReply | undefined {
  const text = message.normalize('NFC').toLowerCase().trim();
  const bangla = /[\u0980-\u09ff]/u.test(text);
  const profile = { label: bangla ? 'প্রোফাইল' : 'Profile', to: '/citizen/profile' };
  const corrections = { label: bangla ? 'সংশোধনের অনুরোধ' : 'My Correction Requests', to: '/citizen/corrections' };
  const permissions = { label: bangla ? 'অনুমতি' : 'Permissions', to: '/citizen/permissions' };

  const banglish = !bangla && /\b(?:ki|kivabe|kibhabe|kore|kara|konta|mane|ache|hoy|niye|bolen|bolo|amar|kon)\b/i.test(text);
  const localize = (en: string, bn: string, romanized: string) => bangla ? bn : banglish ? romanized : en;

  if (/\b(?:live|planned|integrat\w*|connected|link(?:s|ed|ing)?|source\w*)\b.*\b(?:nid|passport|driving|government|records?|sctn)\b|\b(?:nid|passport|driving|sctn|government)\b.*\b(?:live|planned|integrat\w*|connected|link(?:s|ed|ing)?|source\w*)\b|এনআইডি.*(?:সংযোগ|চালু|যুক্ত)|(?:সংযোগ|চালু).*এনআইডি/u.test(text)) {
    return {
      text: localize(
        'SCTN is planned to use the National ID (NID) to link checks across NID, passport, driving licence, birth registration, education, and tax records. I don’t have confirmation that these government connections are live.',
        'পরিকল্পনা অনুযায়ী, এনআইডি দিয়ে জাতীয় পরিচয়পত্র, পাসপোর্ট, ড্রাইভিং লাইসেন্স, জন্মনিবন্ধন, শিক্ষা ও করের রেকর্ডের যাচাই যুক্ত হবে। এসব সরকারি সংযোগ চালু আছে কি না, সে তথ্য আমার কাছে নেই।',
        'Plan holo NID diye NID, passport, driving licence, birth registration, education, ar tax record-er check link kora. Ei government connection-gulo live kina, amar kache confirmed information nei.'
      ),
      links: []
    };
  }
  if (/\bhow (?:does|will) sctn (?:work|verify)\b|\bsctn\b.*\b(?:kivabe|kibhabe) (?:kaj|jachai)\b|এসসিটিএন কীভাবে (?:কাজ|যাচাই)|\bover 18\b.*\b(?:sctn|permission|citizen)\b/u.test(text)) {
    return {
      text: localize(
        'A bank or employer requests a check and says what it needs, why, and for how long. You see who asked and can approve or reject. SCTN is designed to use an authorized source and share only the permitted result, for example “Over 18: Yes” without sharing your birth date. The activity goes in an audit log, and you can revoke permission for future checks.',
        'ব্যাংক বা নিয়োগকর্তা জানায় কী যাচাই করতে চায়, কেন এবং কত দিনের জন্য। কে অনুরোধ করেছে দেখে আপনি অনুমোদন বা প্রত্যাখ্যান করতে পারেন। পরিকল্পনা অনুযায়ী অনুমোদিত উৎস থেকে শুধু অনুমতির ফল জানানো হবে, যেমন জন্মতারিখ না বলে «বয়স ১৮ বছরের বেশি: হ্যাঁ»। কাজটি অডিট লগে থাকে এবং ভবিষ্যতের যাচাইয়ের অনুমতি বাতিল করতে পারেন।',
        'Bank ba employer bole ki check korte chay, keno, ar koto shomoyer jonno. Ke request koreche dekhe apni approve ba reject korte paren. Plan onujayi authorized source theke shudhu allowed result share hobe, jemon “Over 18: Yes”, exact birth date chara. Activity audit log-e thakbe, ar future check-er permission revoke korte parben.'
      ),
      links: [permissions]
    };
  }
  if (/\b(?:what is sctn|what does sctn (?:stand for|mean|do)|sctn(?: 2[.][o0])? full form|what is the (?:full form|meaning) of sctn|who (?:made|built|created|developed) sctn)\b|\bsctn(?: 2[.][o0])?\s+(?:ki|mane|kar project)\b|(?:এসসিটিএন|SCTN)(?: ২[.][০ও])?\s*(?:কী|কি|মানে|পূর্ণরূপ|কার প্রকল্প)|এসসিটিএনের পূর্ণরূপ/iu.test(text)) {
    return {
      text: localize(
        'SCTN stands for Smart Citizen Trust Network. It’s a project by The Challengers, designed as a government-first digital verification system for Bangladesh. The goal is to let citizens control what institutions can verify about them.',
        'SCTN-এর পূর্ণরূপ Smart Citizen Trust Network। এটি The Challengers-এর একটি প্রকল্প। বাংলাদেশের সরকারি ব্যবস্থাকে কেন্দ্র করে ডিজিটাল যাচাইয়ের জন্য এটি তৈরি করা হচ্ছে, যাতে নাগরিকেরা ঠিক করতে পারেন প্রতিষ্ঠানগুলো তাঁদের সম্পর্কে কী যাচাই করতে পারবে।',
        'SCTN mane Smart Citizen Trust Network. Eta The Challengers-er project. Bangladesh-er jonno government-first digital verification system hisebe design kora hoyeche, jate citizen-ra thik korte paren kon institution tader shomporke ki verify korte parbe.'
      ),
      links: []
    };
  }
  if (/\b(?:who (?:reviews|approves) (?:my|a|the) correction|what happens (?:after i submit|when .*correction)|how long .*correction)\b|কে .*সংশোধন .*পর্যালোচনা/u.test(text)) {
    return {
      text: localize(
        'A human reviewer makes the final decision. For a correction, use the official SCTN form, identify the affected field, explain the change, and complete the identity check in the portal before submitting. The proposed security checks flag suspicious sessions for extra review. Open My Correction Requests to track the outcome.',
        'চূড়ান্ত সিদ্ধান্ত নেন একজন মানব পর্যালোচক। অফিসিয়াল SCTN ফর্মে ভুল তথ্য বেছে কারণ লিখুন এবং জমা দেওয়ার আগে পোর্টালে পরিচয় যাচাই করুন। প্রস্তাবিত নিরাপত্তা ব্যবস্থা সন্দেহজনক সেশন বাড়তি পর্যালোচনার জন্য চিহ্নিত করবে। ফলাফল দেখতে সংশোধনের অনুরোধ পাতা খুলুন।',
        'Final decision ekjon human reviewer nen. Official SCTN form-e vul field select kore karon likhun, ar submit-er age portal-e identity verify korun. Proposed security check suspicious session extra review-er jonno flag korbe. Result dekhte My Correction Requests khulun.'
      ),
      links: [corrections]
    };
  }

  const asksHowToUseSctn = banglish && /\b(?:sctn(?: app)?\s+(?:kivabe|kibhabe)\s+(?:use|bebohar)|(?:kivabe|kibhabe)\s+sctn(?: app)?\s+(?:use|bebohar))\b/u.test(text);
  if (asksHowToUseSctn || /\b(?:what is sctn|what does sctn do|what is this (?:app|web\s?app|website|project)|what can (?:i do here|you do)|how (?:do i|can i|to) use (?:this|the|sctn)|how (?:does this work|do i get started)|(?:use|using) this (?:app|web\s?app|website))\b|কীভাবে (?:এই|এসসিটিএন)|এসসিটিএন কী/u.test(text)) {
    return {
      text: localize(
        'Start in Profile to check your records. If something is wrong, select Request a correction, choose the field, and add the correct value and a reason. Preview it before submitting. Use My Correction Requests to see the decision and Permissions to manage who can access your information.',
        'শুরু করতে প্রোফাইল থেকে আপনার তথ্য দেখুন। ভুল থাকলে প্রোফাইলে «সংশোধনের অনুরোধ করুন» চাপুন, তথ্য বাছুন, কারণ লিখুন এবং জমা দেওয়ার আগে পর্যালোচনা করুন। সংশোধনের অনুরোধ পাতায় সিদ্ধান্ত দেখুন। অনুমতি পাতায় ঠিক করুন কে আপনার তথ্য দেখতে পারবে।',
        'Profile theke nijer record dekhun. Vul thakle Request a correction select korun, field bachun, shothik value ar karon din. Submit-er age preview dekhun. Decision dekhte My Correction Requests, ar access manage korte Permissions khulun.'
      ),
      links: [profile, corrections, permissions]
    };
  }
  if (/\b(?:who (?:can|could) (?:see|access)|where (?:do i|can i) manage (?:permissions|consent)|how (?:do i|can i) (?:revoke|remove|grant) access)\b|কারা আমার তথ্য|অনুমতি বাতিল/u.test(text)) {
    return {
      text: localize(
        'Open Permissions to see each requester’s role and which records they asked to access. Choose a duration before approving, or reject the request. Use Remove Access to revoke an active approval.',
        'অনুমতি পাতায় আবেদনকারীর ভূমিকা এবং চাওয়া তথ্য দেখুন। সময়সীমা বেছে অনুমোদন বা প্রত্যাখ্যান করুন। সক্রিয় অনুমতি বাতিল করতে «Remove Access» চাপুন।',
        'Permissions-e ke kon record dekhte chay ta dekhun. Shomoy bachai kore approve ba reject korun. Active permission batil korte Remove Access chapun.'
      ),
      links: [permissions]
    };
  }
  return undefined;
}

export function assistantTranscriptText(input: string) {
  const text = input.trim();
  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|\b(?:password|passcode|otp|pin|nid|passport number)\s*(?:is|:|=)\s*\S|(?:পাসওয়ার্ড|ওটিপি)\s*[:=]?\s*[0-9০-৯]{4,}/iu.test(text)) {
    return 'Private information removed';
  }
  // A correction reference is safe to display. Long numbers in surrounding text are hidden.
  return text.replace(/SCTN-CR-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9০-৯]{6,}/gi,
    value => value.toUpperCase().startsWith('SCTN-CR-') ? value : '[number hidden]');
}

