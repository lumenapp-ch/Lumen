// “My routines”: English version of routinen-texte.js (same structure, see there).
window.LUMEN_ROUTINEN = {
  w: {
    titel: 'My routines', lead: 'A routine gives your morning a direction and carries you in the evening when you are tired. You decided long before.',
    womit: 'Where will you start?', eine: 'One is enough to begin with.',
    noch: 'Another one?', nochText: 'Give the first one a few weeks to take root. You can add another whenever you like.',
    ruht: 'Paused. Lumen shows you nothing about it and sends no notifications.', aendern: 'Change', kleinstes: 'Just the smallest step today', alle: 'All the steps after all',
    mitteilungen: 'Notifications and times', hilft: 'Why this helps', warum: 'Why routines matter so much to us', zurueck: 'Back',
    beispiele: 'Examples you can use', beispieleText: 'Tap one and change whatever doesn’t suit you.',
    beginnt: 'What sets it off?', beginntText: 'Something you do every day anyway. That is what you attach your routine to.', eigenerMoment: 'Or a moment of your own', nehmen: 'Use this',
    dann: 'What comes next?', dannText: 'Choose one to three steps, in whatever order you like.', voll: 'Three is enough. Tap one to remove it.', ersterSchritt: 'Your first step will appear here',
    eigener: 'Or something of your own', dazu: 'Add', schwer: 'And on hard days?', schwerText: 'Then this one step is enough. That way you don’t lose the thread.',
    beginnen: 'This is how I’ll start', sichern: 'Save', weg: 'Remove this routine'
  },
  zeiten: {
    morgen: { n: 'Morning', w: 'What you reach for first sets the direction of the day.', fertig: 'Done. Bring on the day.', passt: 'A good fit for you: mornings have often been hard.',
      a: ['After getting up', 'After brushing my teeth', 'After my first coffee'],
      s: [{ t: 'Drink a glass of water', w: 'Easy to do, even when you’re still half asleep.' }, { t: 'A short morning prayer', w: 'Before you touch your phone. Two minutes are enough.', ohne: ['Two minutes of quiet', 'Before you touch your phone, by an open window.'] }, { t: 'Go outside for ten minutes', w: 'Light and movement wake you up.' }, { t: 'Make the bed', w: 'One thing is already done.' }, { t: 'Look ahead: when will it get difficult today?', w: 'Then the hard moment catches you less by surprise.' }],
      bsp: [['Short of time', [0, 1]], ['Getting moving', [3, 2, 4]]],
      t: 'The morning sets the direction', x: 'If you start scrolling in bed, you let others decide what fills your mind. Ten minutes without a screen are enough for the day to begin with you. Studies suggest that new habits also take hold better in the morning.',
      zb: 'For example: get up, drink some water, say a short prayer, go outside.', zbOhne: 'For example: get up, drink some water, be quiet for a moment, go outside.' },
    heim: { n: 'Coming home', w: 'The tension falls away, and your hand reaches for the phone.', fertig: 'Done. Now you’re really home.', passt: 'A good fit for you: this time of day has often been hard.',
      a: ['When the door is shut', 'After taking off my shoes', 'After getting changed'],
      s: [{ t: 'Put my phone in its place in the hallway', w: 'What isn’t in your hand tempts you less.' }, { t: 'Get changed and have a drink of water', w: 'The working day is over.' }, { t: 'Do something with my hands', w: 'Cooking, tidying up or making music fills the empty hour.' }, { t: 'Talk to someone', w: 'A phone call is enough.' }],
      bsp: [['I live alone', [0, 2, 3]], ['A long day at work', [0, 1]]],
      t: 'Coming home is underestimated', x: 'The door closes, the tension falls away, and nobody is watching. That is exactly when your hand reaches for the phone. A set sequence brings you properly home before the empty hour begins.',
      zb: 'For example: put your phone in its place, get changed, have a drink, cook.', zbOhne: 'For example: put your phone in its place, get changed, have a drink, cook.' },
    abend: { n: 'Evening', w: 'Tired and alone is when many people find it hardest.', fertig: 'Done. Sleep well.', passt: 'A good fit for you: evenings have often been hard.',
      a: ['After washing up', 'After brushing my teeth', 'After the news'],
      s: [{ t: 'Charge my phone in the hallway', w: 'Then it won’t be next to you at night.' }, { t: 'Two sentences in the journal', w: 'What was good, what was hard?' }, { t: 'A short evening prayer', w: 'Place the day in good hands.', ohne: ['A quiet minute', 'Let go of the day in peace.'] }, { t: 'Lay out clothes for tomorrow', w: 'The morning starts more easily.' }, { t: 'Read a few pages', w: 'A book comes to an end by itself, a feed doesn’t.' }],
      bsp: [['Falling asleep calmly', [0, 2, 4]], ['Rounding off the day', [0, 1, 3]]],
      t: 'The evening protects the night', x: 'You are tired, perhaps alone, and for many this is the hardest time. That is why you don’t leave the decision until eleven o’clock. By then, whatever tempts you at night is already out in the hallway.',
      zb: 'For example: charge your phone in the hallway, write two sentences, pray, lights out.', zbOhne: 'For example: charge your phone in the hallway, write two sentences, a quiet minute, lights out.' }
  },
  gruende: [
    { t: 'The struggle gets easier', x: 'You still have to fight, but you don’t have to decide all over again every day.', glaube: ['You only decide once', 'After that, you don’t have to work out every day where to begin.'] },
    { t: 'Your mind learns too', x: 'What you often do in the same place happens almost by itself in time. Good things included.' },
    { t: 'Small is enough', x: 'Three steps are plenty. Missing a day hardly sets you back.' }
  ],
  warum: {
    muede: ['From early till late, your routine carries you', 'What begins well in the morning often helps you through the whole day. You start with something you chose yourself, before messages and other people’s wishes arrive.', 'The evening gets easier too. By then you are tired, perhaps alone, and every decision takes strength. That is why good resolutions often fail just when you need them most.', 'This is where a routine helps. You already decided when you were feeling well. In the evening, all that is left is to take the next small step.'],
    verzicht: ['Letting go makes room, a routine fills it', 'When you let go of something, you gain time. That is a good thing, but at first it also feels empty, and old ways like to creep back into the gap. That is why letting go and good habits belong together in Lumen. In the space that opens up, you put something good.'],
    kreis: { t: 'How a habit forms', x: 'Something triggers it, you do something, and it gives you something. Often you can’t prevent the trigger. But you can practise what comes next.',
      teile: ['Trigger', 'What you do', 'What it gives you'],
      alt: { n: 'An old habit', l: ['Tired and alone in bed', 'Picking up the phone', 'Briefly distracted, then empty'], x: 'The trigger is tiredness. The phone promises rest, but it robs you of sleep. And each time, the path there gets shorter.' },
      neu: { n: 'A new routine', l: ['The washing-up is done', 'Charging the phone in the hallway, writing two sentences', 'The day is over, and you fall asleep'], x: 'The trigger is something that happens every evening anyway, so you don’t have to remember it. And each time, this path gets shorter too.' } },
    dreiT: 'Three times that shape your day',
    forschung: { t: 'What research says', x: 'We don’t rely on our feelings alone. Nine papers support what many people know from their own daily lives.', glaube: 'We don’t rely on our feelings alone. Seven papers support what many people know from their own daily lives.',
      luecken: 'Structure leaves fewer gaps', tragen: 'Habits carry you',
      grenze: 'Most of these papers show associations and do not prove a cause. We have not found a study that tests routines directly against pornography. A routine is no substitute for counselling or therapy.', grenzeGlaube: 'Most of these papers show associations and do not prove a cause. A routine is no substitute for counselling or therapy.' },
    erwarten: { t: 'What you can expect', l: [
      ['In the first few days', 'It feels unfamiliar, and you still have to think about it. That is normal. Make the steps so small that you can manage them even when you are tired.'],
      ['After a few weeks', 'Getting started is easier because the trigger reminds you. Now it is worth sticking with it and not adding anything new yet.'],
      ['After about two months', 'For many people it now runs almost by itself. For some it is much quicker, for others it takes nearly a year. Both are fine.'],
      ['If you miss a day', 'A single day hardly changes anything. The next day, simply take the smallest step. If you fall, you don’t go back to zero.']] },
    leichter: { t: 'What makes it easier', l: [
      ['Attach it to something that’s already there', 'After brushing your teeth, after washing up, when the door is shut. That way you need neither an alarm nor a good day.'],
      ['Start smaller than you’d like', 'Three steps at most. What you can manage even on a bad day will last.'],
      ['Make it easy for yourself', 'Put the charging cable in the hallway and the book on your pillow. You are more likely to do what is ready and waiting.'],
      ['Tell someone about it', 'Your trusted person may know what you are practising and ask how it is going. You decide what you share. Lumen sends them nothing about it.']] },
    anders: { t: 'And if your day is different?', l: [
      ['Shift work', 'The time on the clock doesn’t matter, but the order does: come home, wind down, put the phone away, sleep.'],
      ['Weekends and holidays', 'Days off can easily feel long. Keep at least the first and the last step.'],
      ['Away from home', 'In a hotel room, the familiar place is missing. Decide beforehand where the phone will go, and call someone in the evening.']] },
    glaube: ['Faith lives by this too', 'Christians have always prayed at set times, in the morning and in the evening. That takes nothing away from prayer. It makes sure that prayer happens even on days when you feel nothing.'],
    dauerQuelle: 'On how long it takes and on missed days: Singh et al., 2024, and Lally et al., 2010.', los: 'Set up a routine now'
  },
  luecken: {
    fernandez: { z: '104 journals', t: 'Empty hours are hard hours', x: 'Researchers read the journals of men who wanted to give up pornography. One wrote that lying in bed with nothing to do was a strong trigger. To keep going, they relied on things such as exercise, friends, keeping busy and regular sleep.', q: 'Fernandez et al., 2021' },
    bothe: { z: '2,646 people', t: 'Boredom draws people in', x: 'Relieving boredom is one of the reasons why people watch pornography. Those who do so for this reason tend to watch more often and tend to find it harder to keep under control.', q: 'Bőthe et al., 2021' },
    kowalczyk: { z: '108 people', t: 'Unplanned time makes it harder', x: 'In a study of people trying to come off opioids, those in the group without the additional medication who had a lot of unplanned time held out for less long. With work or caring responsibilities, things went well for longer.', q: 'Kowalczyk et al., 2017' },
    bmc: { z: '910,503 people', t: 'An ordered day does you good', x: 'An analysis covering 32 countries shows that where the usual daily routine was disrupted, low mood and anxiety were somewhat more common.', q: 'BMC Medicine, 2024' }
  },
  tragen: {
    wood: { z: '35 to 43%', t: 'Much of the day runs on habit', x: 'That is how much of what students noted down hour by hour they did almost daily and usually in the same place. So what you practise shapes a large part of your day.', q: 'Wood, Quinn and Kashy, 2002' },
    neal: { z: '5 studies', t: 'Habits hold when strength runs out', x: 'In demanding exam weeks, students did what they were firmly used to even more often. This was true of good and bad habits alike. That is why it pays to practise the good ones beforehand.', q: 'Neal, Wood and Drolet, 2013' },
    gollwitzer: { z: '94 tests', t: 'A fixed moment helps', x: 'People who decide in advance when, where and how they will do something are more likely to reach their goal. The difference was medium to large. That is exactly how a routine in Lumen is built: “After washing up, I charge my phone in the hallway.”', q: 'Gollwitzer and Sheeran, 2006' },
    galla: { z: '2,274 people', t: 'Self-control has a lot to do with habit', x: 'People with good self-control often have good habits too and need to force themselves less. The six studies show an association. They do not prove which one is the cause.', q: 'Galla and Duckworth, 2015' },
    singh: { z: 'About 2 months', t: 'That is how long it takes many people', x: 'In a review of 20 studies, the median time was 59 to 66 days, though some individuals needed 4 or 335. Habits usually became stronger when they were done in the morning and freely chosen.', q: 'Singh et al., 2024' }
  }
};
