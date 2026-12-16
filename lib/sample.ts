import { parseChat } from "@/lib/chat/parse";
import { computeStats } from "@/lib/chat/stats";
import { SAMPLE_CHAT_TEXT } from "@/lib/sample-chat";
import type { PublicReport, ReportContent } from "@/lib/types";

const SAMPLE_REPORT_CONTENT: ReportContent = {
  title: "He Texted Like a Boyfriend, Booked Like a Stranger: Ada & Tomi 🎟️🫥",
  deck: "The warmth is real. So is the empty calendar. Peter reads 28 messages and puts the difference on the table.",
  inside: [
    'The "my person" era—and who actually booked the table',
    'A calendar full of almost-plans and one very patient Ada',
    'When "next week" finally has to become a day and a time',
  ],
  opening: [
    "Ada, I have good news and I have a calendar. The good news is that Tomi likes you. The calendar is blank, and that is the whole problem. Twenty-eight messages across eighteen days, and the only confirmed plan in this entire chat is the one you booked.",
    "I'll give him this: he is not cold. He calls you his person. He notices when you go quiet. He asks about the job that has you underwater. If you showed this chat to your friends, half of them would say, \"He's so into you.\" They would be telling the truth. They would also be missing the second column, the one headed **intentions that never became arrangements**.",
    "Tomi is fluent in warmth. You are fluent in follow-through. Together you have built a system where he supplies the feeling of a plan and you supply the plan. It works beautifully, right up until you notice you are the only one with a calendar.",
  ],
  receipts: [
    {
      messageId: "M0005",
      speaker: "Tomi",
      quote: "my person 😌",
      happened:
        "Tomi gives you a label that sounds like a commitment just after you put the first date in your calendar.",
      read: "It is affectionate. It is also free. A nickname costs him nothing and makes you feel chosen. Watch how often the warmest line arrives just after you have done the work.",
      verified: true,
    },
    {
      messageId: "M0008",
      speaker: "Tomi",
      quote: "book it and I'll sort the next one, deal?",
      happened:
        "He offers to take the next date, but only after you have offered to book the first one.",
      read: "This sounds like balance. In practice, he gets the credit for a plan he has not made. The deal is only real if the next plan appears without a reminder from you.",
      verified: true,
    },
    {
      messageId: "M0017",
      speaker: "Tomi",
      quote: "soon though. promise. how are you feeling about the new job?",
      happened:
        "When you ask about the date, he says \"soon\" and immediately turns the conversation toward your stress.",
      read: "The care is real. It also changes the subject. Your hard week becomes the reason not to press him, and he gets to be supportive instead of specific. That is a very polite magic trick.",
      verified: true,
    },
    {
      messageId: "M0020",
      speaker: "Ada",
      quote: "that's sweet. I just don't want to be the only one with a calendar",
      happened:
        "You say the quiet part plainly after he comforts you. He agrees and promises to fix it.",
      read: "This is the best line you send. It is funny, honest and not a lecture. It also tells me you have been keeping score for a while and trying not to sound like it.",
      verified: true,
    },
    {
      messageId: "M0028",
      speaker: "Tomi",
      quote: "next week I'm taking you somewhere. no input from you. I mean it this time.",
      happened:
        "After cancelling Saturday, Tomi makes his biggest promise yet. He still does not name a day.",
      read: "It is new: he is talking like the planner. It is still only a sentence. Do not throw it away and do not build a weekend on it. Let it turn into a time and a place.",
      verified: true,
    },
  ],
  sections: [
    {
      kicker: "WHAT I SEE",
      heading: "You are not chasing him. You are managing the waiting.",
      paragraphs: [
        "There is a version of this story where you are \"too much\". I don't see her. You ask once. You wait three days. You make a joke. When he finally says \"this week swallowed me\", you comfort him. You are not flooding his phone. You are doing something quieter and more expensive: **you keep the door open and stand next to it**.",
        "The cost is that his uncertainty gets to live inside your planning. You cannot make plans for Saturday because maybe. You cannot be annoyed because he is busy. You end up doing all the emotional admin and calling it patience.",
      ],
    },
    {
      kicker: "WHAT I SEE",
      heading: "His warmth is real. So is the gap after it.",
      paragraphs: [
        "I don't think he is stringing you along for sport. He liked that night. He remembers the lighting. He asks how you are. But when it is time to convert affection into a day and a time, something always comes up. The pattern is not \"he doesn't care\". The pattern is **care that stops at the edge of effort**.",
        "One cancellation proves nothing. A cancelled Saturday after two skipped offers starts to look like a system. It keeps the connection close and the commitment small. You get the boyfriend feeling. He keeps the boyfriend freedom.",
      ],
    },
  ],
  mirror: {
    heading: "Stop auditioning for the role of the easy one.",
    body: [
      "You told him you did not want to bring up the new job \"until we had a plan\". Read that again. You made your hard week wait for his calendar. That is not being low-maintenance. That is making yourself smaller so the almost-relationship takes up less space.",
      "You also have a habit of turning your disappointment into a joke before he can see it. It is charming. It also lets both of you off the hook. The joke gets a laugh. The calendar stays empty.",
    ],
    hardTruth:
      "You are not confused about what you want. **You are hoping that being easy to love will make you easy to plan.** Those are different things.",
  },
  counterRead: {
    heading: "Maybe work really is eating him alive.",
    body: [
      "There is a kinder reading, and it deserves air. Work blew up twice. He told you instead of vanishing. He asks about your life. Some people show love through attention, not logistics, and they genuinely mean \"soon\" when they say it. If that is Tomi, he will feel awful about the cancellations and will move differently once the pressure lifts.",
    ],
    whatWouldConfirmIt:
      "He names a day, a time and a place within the next week, without you asking twice. Not \"next week.\" A Thursday. A 7:30. A booking he made. That would turn the promise into evidence.",
  },
  nextMove: {
    headline: "Let the promise have a date on it.",
    body: "Do not remind him again. His last message is the clearest offer he has made, and you should let it be his to keep. When he writes, answer warmly and leave the logistics with him. If next week ends without a day and a time, you have your answer without another interrogation.",
    tryThis: "Okay, I'm holding next week open. You pick the day and I'll show up. 😌",
    dontSend:
      "A paragraph listing every date he cancelled and asking what that says about you. It would be true, and it would still hand him the job of deciding whether you are allowed to be upset.",
    watchFor:
      "He comes back with a day and a time, then actually turns up. Or Saturday passes with another \"rain check\" and a very lovely apology.",
  },
  closing:
    "Ada, you are not hard to plan. You have just been planning around someone who hasn't decided to. Give his last sentence a deadline. Then give yourself the weekend either way.",
};

const SAMPLE_PARSED = parseChat(SAMPLE_CHAT_TEXT);
const SAMPLE_STATS = computeStats(SAMPLE_PARSED.messages);

export const SAMPLE_REPORT: PublicReport = {
  id: "sample",
  createdAt: "2026-12-16T08:00:00.000Z",
  chatType: "partner",
  userName: "Ada",
  participants: ["Ada", "Tomi"],
  stats: SAMPLE_STATS,
  report: SAMPLE_REPORT_CONTENT,
};
