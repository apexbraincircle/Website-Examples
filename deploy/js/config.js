/* ============================================================
   Everything you will want to edit lives here.
   Names, prices, times and contact details are SAMPLES.
   ============================================================ */
window.ZEN = {
  /* Where booking, contact and gift-card forms are sent (your own HTTPS endpoint,
     Formspree, a Supabase edge function...). Empty = preview mode: nothing is sent. */
  endpoint: '',
  sample: true,               /* set false once the details below are real */
  currency: '$',
  dropIn: 24,

  plans: [
    { id: 'rhythm', name: 'Rhythm', price: 89, classes: 4, line: 'Four classes a month, any discipline.', perks: ['Book 7 days ahead', 'Unused classes roll over once'] },
    { id: 'ritual', name: 'Ritual', price: 149, classes: 8, line: 'Eight classes a month, with a little more care.', perks: ['Book 14 days ahead', '10% off massage', 'One guest class a month'] },
    { id: 'everyday', name: 'Everyday', price: 199, classes: Infinity, line: 'Unlimited classes, whenever you need them.', perks: ['Book 21 days ahead', '15% off massage', 'Two guest classes a month', 'Members’ gatherings included'] }
  ],
  packs: [{ n: 1, price: 24, note: 'Drop in' }, { n: 5, price: 110, note: 'Valid 3 months' }, { n: 10, price: 200, note: 'Valid 6 months' }],
  massage: [
    { min: 60, price: 115, line: 'Full back, neck and shoulders with warm stones.' },
    { min: 75, price: 140, line: 'Adds legs and feet at an unhurried pace.' },
    { min: 90, price: 165, line: 'Full-body bodywork with extended stone placement.' }
  ],
  massagePacks: [{ n: 3, min: 60, price: 315 }, { n: 3, min: 90, price: 450 }, { n: 6, min: 60, price: 600 }],
  intro: [
    { name: 'Three-class introduction', price: 49, line: 'Try yoga, Pilates and breathwork within three weeks.' },
    { name: 'Move and restore', price: 125, line: 'One class of your choice and a 60-minute hot stone massage.' }
  ],

  /* add img:'img/name.webp' to a practitioner to replace the initials with a portrait */
  team: [
    { name: 'Maya R.', role: 'yoga', title: 'Yoga instructor', bio: 'Slow vinyasa and gentle flow, with plenty of time to settle into each shape.' },
    { name: 'Daniel O.', role: 'yoga', title: 'Yoga instructor', bio: 'Steady, strength-minded classes with clear options for every level.' },
    { name: 'Elena V.', role: 'pilates', title: 'Pilates instructor', bio: 'Reformer and mat work built on precision, alignment and control.' },
    { name: 'Tomas L.', role: 'pilates', title: 'Pilates instructor', bio: 'Small-group reformer sessions that build stability from the centre out.' },
    { name: 'Priya S.', role: 'breathwork', title: 'Breathwork facilitator', bio: 'Quiet, guided sessions that suit newcomers and regulars alike.' },
    { name: 'Grace K.', role: 'massage', title: 'Massage therapist', bio: 'Hot stone and restorative bodywork, paced to your comfort.' },
    { name: 'Jonah M.', role: 'massage', title: 'Massage therapist', bio: 'Warm stones combined with slow, grounded pressure.' }
  ],

  /* weekly timetable: day 0 = Sunday. [day, time, class, type, level, minutes, instructor, capacity] */
  classes: [
    [1, '07:00', 'Morning Flow', 'Yoga', 'All levels', 60, 'Maya R.', 14], [1, '09:30', 'Reformer Foundations', 'Pilates', 'Beginner', 50, 'Elena V.', 8], [1, '12:15', 'Midday Breath Reset', 'Breathwork', 'All levels', 30, 'Priya S.', 16], [1, '18:00', 'Slow Vinyasa', 'Yoga', 'Intermediate', 60, 'Daniel O.', 14],
    [2, '07:00', 'Mat Pilates', 'Pilates', 'All levels', 50, 'Tomas L.', 12], [2, '10:00', 'Gentle Yoga', 'Yoga', 'Beginner', 60, 'Maya R.', 14], [2, '17:30', 'Reformer Flow', 'Pilates', 'Intermediate', 50, 'Elena V.', 8], [2, '19:15', 'Evening Breathwork', 'Breathwork', 'Beginner', 45, 'Priya S.', 16],
    [3, '07:00', 'Morning Flow', 'Yoga', 'All levels', 60, 'Daniel O.', 14], [3, '09:30', 'Reformer Foundations', 'Pilates', 'Beginner', 50, 'Tomas L.', 8], [3, '12:15', 'Midday Breath Reset', 'Breathwork', 'All levels', 30, 'Priya S.', 16], [3, '18:30', 'Restorative Yoga', 'Yoga', 'Beginner', 75, 'Maya R.', 12],
    [4, '07:00', 'Reformer Strength', 'Pilates', 'Advanced', 50, 'Elena V.', 8], [4, '10:00', 'Gentle Yoga', 'Yoga', 'Beginner', 60, 'Maya R.', 14], [4, '17:30', 'Mat Pilates', 'Pilates', 'All levels', 50, 'Tomas L.', 12], [4, '19:15', 'Breath and Stillness', 'Breathwork', 'Intermediate', 60, 'Priya S.', 16],
    [5, '07:00', 'Slow Vinyasa', 'Yoga', 'Intermediate', 60, 'Daniel O.', 14], [5, '12:00', 'Reformer Flow', 'Pilates', 'Intermediate', 50, 'Tomas L.', 8], [5, '17:30', 'Unwind Yoga', 'Yoga', 'All levels', 60, 'Maya R.', 14],
    [6, '08:30', 'Weekend Flow', 'Yoga', 'All levels', 75, 'Daniel O.', 16], [6, '10:15', 'Reformer Foundations', 'Pilates', 'Beginner', 50, 'Elena V.', 8], [6, '11:30', 'Introduction to Breathwork', 'Breathwork', 'Beginner', 45, 'Priya S.', 16],
    [0, '09:00', 'Slow Sunday Yoga', 'Yoga', 'All levels', 75, 'Maya R.', 16], [0, '10:45', 'Mat Pilates', 'Pilates', 'All levels', 50, 'Tomas L.', 12], [0, '17:00', 'Sunday Breath Circle', 'Breathwork', 'All levels', 60, 'Priya S.', 18]
  ],
  massageTimes: ['10:00', '11:45', '13:30', '15:15', '17:00', '18:30'],
  massageClosed: [1],          /* weekdays with no massage appointments */

  /* nth: which occurrence of the weekday in the month */
  events: [
    { kind: 'events', nth: 1, day: 6, time: '07:15', name: 'Sunrise yoga and tea', price: 'Free for members, $15 guests', line: 'An hour of gentle movement as the light comes in, then tea together.' },
    { kind: 'workshops', nth: 2, day: 0, time: '13:00', name: 'Breathwork foundations', price: '$45', line: 'A two-hour workshop on pace, posture and building a short daily practice.' },
    { kind: 'workshops', nth: 3, day: 6, time: '13:00', name: 'Meet the reformer', price: '$40', line: 'Learn the springs, straps and settings before your first Pilates class.' },
    { kind: 'experiences', nth: 4, day: 5, time: '18:30', name: 'Stillness evening', price: '$30', line: 'Restorative yoga, guided breathing and quiet conversation by lamplight.' }
  ],
  hours: [['Monday to Friday', '6:30 am to 8:30 pm'], ['Saturday', '8:00 am to 5:00 pm'], ['Sunday', '8:30 am to 6:30 pm']],
  contact: { address: '24 Stillwater Lane, Suite 2', email: 'hello@example.com', phone: '(555) 555-0142' }
};
