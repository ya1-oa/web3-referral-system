import type { ReactNode } from 'react';
import { BarChart2, Brain, Gauge, LineChart, TestTube, TrendingUp } from 'lucide-react';

export interface Lesson {
  id: string;
  title: string;
  notes: string[];
  completed: boolean;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  level: string;
  tier: 'basic' | 'advanced' | 'pro';
  lessons: Lesson[];
}

const lesson = (id: string, title: string, ...notes: string[]): Lesson => ({ id, title, notes, completed: false });
const icon = 'w-6 h-6 text-cyan-400';

/** Basic courses are open to everyone. The others open with a live membership. */
export const modules: Module[] = [
  {
    id: 'market-basics',
    title: 'Market Fundamentals',
    description: 'How a price is made and who makes it',
    icon: <TestTube className={icon} />,
    level: 'Beginner',
    tier: 'basic',
    lessons: [
      lesson('structure', 'How a market is built',
        'Every market is a list of offers. Buyers say the most they would pay (the bid), sellers say the least they would take (the ask), and the gap between the two is the spread.',
        'The price you see on a chart is only the last trade. If the best bid is $99 and the best ask is $101, buying and selling again straight away costs you $2, before any fee.',
        'Try it: open any market, write down the bid and the ask, and work out what one round trip would cost you.'),
      lesson('orders', 'Order types',
        'A market order says “now, at whatever price”. A limit order says “this price or better, or not at all”. A stop order sleeps until a price is touched and then becomes a market order.',
        'The choice is between certainty of filling and certainty of price. In a quiet market that difference is small. In a fast one it can be the whole trade.',
        'Try it: for a plan you already have, write which order you would use to enter, to take profit and to get out if you are wrong.'),
      lesson('price-action', 'Reading price without indicators',
        'A rising market makes higher highs and higher lows. A falling one makes lower highs and lower lows. When neither is true it is moving sideways, which is what markets do much of the time.',
        'Mark the last three swing highs and lows on a chart before you look at anything else. If you cannot say which of the three states it is in, that is an answer too.',
        'Try it: do this on a daily chart and on an hourly chart of the same market, and note where they disagree.'),
      lesson('participants', 'Who is on the other side',
        'Some people trade because they need to: an airline buying fuel, a company changing currency. Some earn the spread by always quoting both sides. Some hold for years, and some for seconds.',
        'Every time you buy, someone chose to sell to you. Asking why they might want to is one of the cheapest checks you can make.',
        'Try it: take your last trade, real or on paper, and write one sentence from the point of view of the person who took the other side.'),
    ],
  },
  {
    id: 'technical-analysis',
    title: 'Technical Analysis Lab',
    description: 'Charts treated as evidence to be tested',
    icon: <LineChart className={icon} />,
    level: 'Beginner',
    tier: 'basic',
    lessons: [
      lesson('levels', 'Support and resistance',
        'A level is a price where the market turned before. It matters because people remember it: some regret missing it, some want out at the price they paid.',
        'Levels are areas, not lines. If a chart needs more than four or five of them, most are decoration.',
        'Try it: mark three levels on a chart from six months ago, then scroll forward and count how many held.'),
      lesson('averages', 'Moving averages',
        'A 20-day average is the mean of the last 20 closing prices. It smooths the noise, and the cost is that it always arrives late.',
        'A longer average is smoother and later. No setting escapes that trade, so pick one for a reason and leave it alone.',
        'Try it: average the last five closes of any market by hand once. You will never misread the line again.'),
      lesson('volume', 'Volume',
        'Volume counts how much changed hands. A move on heavy volume had many people behind it. The same move on thin volume may have had very few.',
        'Compare volume with its own recent average, never with another market.',
        'Try it: find the three busiest days of the last year on one chart and write what happened to price in the week after each.'),
      lesson('hypothesis', 'Turning a pattern into a test',
        '“This looks like a flag” cannot be wrong, so it cannot teach you anything. “After a 10% rise and three quiet days, the next five days are up more often than not” can be counted.',
        'Write the rule before you look at the results, count every case including the ones you dislike, and compare with what happens on ordinary days.',
        'Try it: write one pattern you believe in as a rule that a stranger could follow without asking you anything.'),
    ],
  },
  {
    id: 'risk-management',
    title: 'Risk Management',
    description: 'Deciding what you can lose before what you might gain',
    icon: <Gauge className={icon} />,
    level: 'Intermediate',
    tier: 'basic',
    lessons: [
      lesson('sizing', 'Position sizing',
        'Start from the loss, not the trade. With $5,000 and a rule of risking 1%, one trade may lose $50. If your exit is $2 below your entry, that is 25 units.',
        'The formula is money at risk divided by distance to the exit. A wider exit means a smaller position, never a bigger risk.',
        'Try it: work out the size for a $10,000 account risking 0.5% with an exit $4 away. (12.5 units.)'),
      lesson('ratio', 'Risk, reward and how often you are right',
        'If you risk $1 to make $2, you break even by being right one time in three. If you risk $2 to make $1, you must be right two times in three.',
        'Neither is better by itself. What matters is the average: chance of winning times the win, minus chance of losing times the loss, minus costs.',
        'Try it: right 40% of the time, winning $150 and losing $100. What is the average trade worth? ($0. Costs make it negative.)'),
      lesson('drawdown', 'Drawdowns',
        'Losing 10% needs an 11% gain to recover. Losing 50% needs 100%. The hole gets steeper the deeper you are.',
        'Runs of losses are normal. Someone who is right half the time should expect several losses in a row before long, so choose a size you could keep trading through one.',
        'Try it: flip a coin 50 times and write down the longest run of tails.'),
      lesson('journal', 'The trading journal',
        'Write the reason, the size and the exit before the trade, and what really happened after it. Without the first half you will remember a better reason than the one you had.',
        'Every twenty entries, sort them by the reason you gave. One or two reasons usually account for most of the damage.',
        'Try it: write a full entry for a trade you are not going to take.'),
    ],
  },
  {
    id: 'advanced-patterns',
    title: 'Advanced Pattern Recognition',
    description: 'What crowds do, and how to check that you are not one',
    icon: <Brain className={icon} />,
    level: 'Advanced',
    tier: 'advanced',
    lessons: [
      lesson('regimes', 'Market regimes',
        'The same rule can work for a year and fail for the next, because calm and stormy markets reward different things. Regime is the name for which one you are in.',
        'A simple measure is the average daily range over the last 20 days against the last 200. Well above one is stormy, well below is calm.',
        'Try it: split a year of one market into calm and stormy months, and see which kind your last idea did well in.'),
      lesson('false-breaks', 'False breaks',
        'Price often pushes just past an obvious level and comes straight back. Many exits sit there, and once they have been filled there is nobody left to push.',
        'Waiting for a close beyond the level, and not only a touch, avoids some of these and makes you later on the real ones. Count both before deciding.',
        'Try it: take ten breaks of a recent high and record how many were back inside within two days.'),
      lesson('bias', 'The mistakes everyone makes',
        'We see patterns in noise, remember our wins, hold losers in the hope of being right and sell winners to feel right. Knowing this does not switch it off.',
        'Rules written in advance do help, because they were made by someone who was not losing money at the time.',
        'Try it: write down one decision you will never again make while a trade is open.'),
      lesson('confluence', 'When signals agree',
        'Three indicators built from the same prices are one signal wearing three hats. Agreement means something only when the sources are different.',
        'Price, volume, time of day and what related markets are doing are closer to independent.',
        'Try it: list everything you check before a trade and cross out whatever is calculated from the same numbers.'),
    ],
  },
  {
    id: 'quant-strategies',
    title: 'Quantitative Strategies',
    description: 'Rules a computer could follow, tested honestly',
    icon: <BarChart2 className={icon} />,
    level: 'Advanced',
    tier: 'advanced',
    lessons: [
      lesson('backtest', 'A fair backtest',
        'A backtest runs your rule over old prices. The commonest mistake is using something you could not have known yet, such as buying at the open because of that day’s close.',
        'Include fees and the spread, include markets that no longer exist, and assume you were filled at a slightly worse price than you hoped.',
        'Try it: take a rule that looks good and add 0.2% of cost to each trade. See what is left.'),
      lesson('overfitting', 'Overfitting',
        'Try enough settings and one of them will have worked beautifully in the past by luck alone. The more knobs a rule has, the easier it is to fool yourself.',
        'Keep back a third of your data and never look at it until the rule is finished. You get to use it once.',
        'Try it: change each setting of a rule a little. If the result collapses, you had found the setting and not an effect.'),
      lesson('mean-reversion', 'Trend and return',
        'Trend rules buy strength and are wrong often, with a few large wins. Return rules buy weakness and are right often, with a few large losses.',
        'They hurt at different times, which is why some people run both, small.',
        'Try it: for each kind, write what its worst month would look like and whether you would still be following it at the end.'),
      lesson('automation', 'From rule to program',
        'A program does exactly what you wrote, all day, including the part you got wrong. Limits belong in it from the first day: the most it may lose, hold and send per minute.',
        'Run it with no money, then with very little, and compare each fill with what the test said you would get.',
        'Try it: write the three conditions that should make your program stop and call you.'),
    ],
  },
  {
    id: 'institutional',
    title: 'Institutional Trading Lab',
    description: 'How a professional desk runs its day',
    icon: <TrendingUp className={icon} />,
    level: 'Pro',
    tier: 'pro',
    lessons: [
      lesson('desk', 'How a desk is organised',
        'On a desk, the person who decides, the person who trades and the person who checks the risk are three different people. That is on purpose.',
        'Working alone, you can still separate them in time: decide in the evening, trade in the morning, check on Friday.',
        'Try it: put those three jobs in your calendar for next week.'),
      lesson('execution', 'Getting in without being seen',
        'A large order moves the price against itself. Desks split it across the day, often in proportion to how much normally trades each hour.',
        'They judge the result against the average price of the day, weighted by volume. Doing better than that average is a good day’s work.',
        'Try it: take a day’s hourly prices and volumes and work out the volume-weighted average.'),
      lesson('portfolio', 'Risk across the whole book',
        'Five positions that rise and fall together are one large position. Desks add up risk by what moves together, not by counting names.',
        'The useful question is what the whole book loses on a bad day, not whether each piece looks reasonable.',
        'Try it: write your holdings down and guess what each would do if the largest fell 20% tomorrow.'),
      lesson('review', 'The weekly review',
        'A good review separates the decision from the result. A sound decision can lose and a careless one can win, and only one of them is worth repeating.',
        'End with a single change for next week. Two changes at once and you will not know which one mattered.',
        'Try it: grade your last five decisions without looking at how they turned out.'),
    ],
  },
];
