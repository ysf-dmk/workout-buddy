export default {
  app: { name: 'Workout Buddy' },
  common: {
    save: 'Save', saving: 'Saving…', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', close: 'Close', back: 'Back', retry: 'Try again',
    loading: 'Loading…', search: 'Search', add: 'Add', done: 'Done', confirm: 'Confirm', remove: 'Remove', rename: 'Rename', start: 'Start',
    errorGeneric: 'Something went wrong. Try again.', errorNetwork: 'Can’t reach the server. Check your connection and try again.',
    kcal: 'kcal', reps: 'reps', sets: 'sets', set: 'Set', none: 'None yet', optional: 'optional', today: 'Today', yes: 'Yes', no: 'No'
  },
  nav: { today: 'Today', train: 'Train', progress: 'Progress', buddy: 'Buddy', more: 'More', nutrition: 'Nutrition', library: 'Exercises', coach: 'Coach', notifications: 'Notifications', settings: 'Settings', admin: 'Admin', history: 'History' },
  auth: {
    tagline: 'Log your lifts, see your progress, and train with someone who keeps you showing up.',
    createAccount: 'Create an account', haveAccount: 'I already have an account', login: 'Log in', loggingIn: 'Logging in…', register: 'Create account', registering: 'Creating account…',
    email: 'Email', password: 'Password', passwordHint: 'At least 8 characters', name: 'First name', noAccount: 'New here?', signUp: 'Create an account', alreadyHave: 'Already have an account?',
    welcomeBack: 'Welcome back', startTitle: 'Let’s get you set up', logout: 'Log out'
  },
  onboarding: {
    title: 'Your training profile', intro: 'This tells the app how to suggest progress and who to match you with. You can change it any time.',
    goal: 'Your main goal', experience: 'Experience', days: 'Days you plan to train', gym: 'Where you train', gymPlaceholder: 'e.g. Basic-Fit La Défense, or Home',
    buddy: 'Match me with a workout buddy', buddyHint: 'Other people looking for a buddy can see your first name, goal and level. Nothing else is shared until you both agree.',
    calories: 'Daily calorie target', caloriesHint: 'Leave empty if you don’t track food.', finish: 'Save profile'
  },
  goal: { build_muscle: 'Build muscle', lose_fat: 'Lose fat', get_stronger: 'Get stronger', stay_fit: 'Stay fit' },
  level: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  levelHint: { beginner: 'Less than a year of regular training', intermediate: '1–3 years', advanced: 'More than 3 years' },
  muscle: { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', legs: 'Legs', glutes: 'Glutes', core: 'Core', full_body: 'Full body', cardio: 'Cardio' },
  equipment: { barbell: 'Barbell', dumbbell: 'Dumbbell', machine: 'Machine', cable: 'Cable', bodyweight: 'Bodyweight', kettlebell: 'Kettlebell', band: 'Band', other: 'Other' },
  today: {
    seeAll: 'See all {{count}}', streakUnit_one: 'session streak', streakUnit_other: 'session streak', workoutsUnit_one: 'workout', workoutsUnit_other: 'workouts',
    hello: 'Hi {{name}}', weekBar: 'This week', streak_one: '{{count}} session streak', streak_other: '{{count}} session streak', noStreak: 'Start a streak today',
    plannedToday: 'Today is a training day.', trainedToday: 'Trained today. Nice work.', restDay: 'Rest day. Recovery counts too.', nextSession: 'Next session: {{day}}',
    startWorkout: 'Start a workout', resume: 'Resume workout', suggestions: 'Ready to progress', calories: 'Food today', caloriesLeft: '{{count}} kcal left', caloriesOver: '{{count}} kcal over',
    noTarget: 'No calorie target set', logFood: 'Log food', buddyCard: 'Your buddy', findBuddy: 'Find a workout buddy', findBuddyHint: 'Someone at your gym with a similar goal and schedule.',
    weekStats: 'Last 7 days', workouts_one: '{{count}} workout', workouts_other: '{{count}} workouts', volume: '{{v}} lifted', plateaus: 'Stalled exercises',
    plateauHint: 'No progress for {{count}} sessions. Try changing reps, rest or exercise order.', setupProfile: 'Finish your profile to plan your week'
  },
  suggestion: {
    title: '{{name}}', body: 'You hit {{current}} twice in a row. Try {{next}} next time.', accept: 'Accept', adjust: 'Adjust', dismiss: 'Not now',
    accepted: 'New target saved', dismissed: 'Suggestion dismissed', adjustTitle: 'Adjust your next target', newTarget: 'Next target'
  },
  train: {
    title: 'Train', empty: 'Start empty', emptyHint: 'Add exercises as you go', templates: 'Your templates', noTemplates: 'No templates yet. Finish a workout and save it as a template to start it in one tap next time.',
    exercises_one: '{{count}} exercise', exercises_other: '{{count}} exercises', renameTemplate: 'Rename template', deleteTemplate: 'Delete this template?', deleteTemplateHint: 'Workouts you already logged with it are kept.',
    templateName: 'Template name', history: 'Workout history', inProgress: 'A workout is in progress'
  },
  workout: {
    untitled: 'Workout', addExercise: 'Add exercise', addSet: 'Add set', finish: 'Finish workout', finishing: 'Saving workout…', discard: 'Discard workout',
    discardConfirm: 'Discard this workout? Nothing will be saved.', removeExercise: 'Remove exercise', lastTime: 'Last time', target: 'Target', noSets: 'No sets yet',
    weight: 'Weight', reps: 'Reps', rest: 'Rest', restTimer: 'Rest timer', restDone: 'Rest is over. Next set!', skip: 'Skip', elapsed: 'Elapsed', emptyTitle: 'Add your first exercise',
    emptyHint: 'Pick from the library. You can log sets right away.', shareWithBuddy: 'Share this workout with my buddy', finishTitle: 'Finish workout?',
    nameLabel: 'Name', summary: 'Workout saved', newRecord: 'New personal record', newRecords: 'New personal records', duration: '{{count}} min', saveTemplate: 'Save as template',
    templateSaved: 'Template saved', backHome: 'Back to today', setsCount: '{{count}} sets', editSet: 'Edit set', needOneSet: 'Log at least one set before finishing',
    pickExercise: 'Choose an exercise', searchExercises: 'Search exercises', nothingFound: 'No exercises match. Try another word or filter.'
  },
  history: { title: 'Workout history', empty: 'No workouts yet. Your finished workouts will show up here, newest first.', shared: 'Shared with buddy', private: 'Private', deleteConfirm: 'Delete this workout from your history?' },
  progress: {
    title: 'Progress', records: 'Personal records', exercises: 'Your exercises', empty: 'Finish a workout to see your progress here.', chart: 'Progress chart',
    metric: { topWeightKg: 'Top weight', estimatedOneRepMaxKg: 'Estimated 1RM', volumeKg: 'Volume' }, noData: 'No data for this exercise yet. Log it in a workout and your chart starts here.',
    best: 'Best', e1rm: 'Est. 1RM', plateau: 'Plateau', plateauLong: 'No progress for {{count}} sessions', sessions_one: '{{count}} session', sessions_other: '{{count}} sessions', currentTarget: 'Current target', last: 'Last done {{when}}'
  },
  library: { title: 'Exercises', all: 'All', search: 'Search by name', muscle: 'Muscle group', equipment: 'Equipment', count_one: '{{count}} exercise', count_other: '{{count}} exercises', video: 'Demo video', watchOnYoutube: 'Search the demo on YouTube', howTo: 'How to do it', addToWorkout: 'Add to my workout' },
  nutrition: {
    title: 'Nutrition', today: 'Today', addFood: 'Add food', searchPlaceholder: 'Search a food, e.g. greek yogurt', searchHint: 'Data from Open Food Facts', per100: 'per 100 g',
    quantity: 'Quantity (g)', manual: 'Add manually', manualTitle: 'Add a food manually', foodName: 'Food', calories: 'Calories', protein: 'Protein', carbs: 'Carbs', fat: 'Fat',
    logged: 'Added to today', empty: 'Nothing logged today. Add your first meal to see your total.', week: 'Last 7 days', target: 'of {{count}} kcal', noResults: 'No foods found. Try another word or add it manually.', deleteConfirm: 'Remove this food?'
  },
  buddy: {
    title: 'Buddy', candidates: 'Suggested buddies', noCandidates: 'Nobody matches yet. Check back soon, new people join every week.', optInTitle: 'Buddy matching is off',
    optInBody: 'Turn it on to see people with a similar goal, level and schedule. They only see your first name, goal and level until you both agree.', turnOn: 'Turn on buddy matching',
    match: '{{percent}}% match', sameGoal: 'Same goal', sameLevel: 'Same level', sameGym: 'Same gym', sharedDays_one: '{{count}} shared day', sharedDays_other: '{{count}} shared days',
    send: 'Send request', sent: 'Request sent', requests: 'Requests', incoming: '{{name}} wants to train with you', outgoing: 'Waiting for {{name}}', accept: 'Accept', decline: 'Decline', cancelRequest: 'Cancel',
    yourBuddy: 'Your buddy', since: 'Buddies since {{date}}', yourStreak: 'You', theirStreak: '{{name}}', streakUnit: 'streak', sharedWorkouts: 'Shared workouts', noShared: '{{name}} hasn’t shared a workout yet.',
    end: 'End pairing', endConfirm: 'End your pairing with {{name}}? They immediately lose access to your shared workouts.', ended: 'Pairing ended', needProfile: 'Set up your training profile first.'
  },
  notifications: {
    title: 'Notifications', empty: 'You’re all caught up.', markAll: 'Mark all as read',
    missed_session: 'You missed your session on {{date}}. One workout today gets you back on track.', streak_risk: 'Your {{streak}} session streak ends today unless you train.',
    buddy_workout: '{{buddyName}} just finished a workout. Your turn?', buddy_request: '{{fromName}} sent you a buddy request.', buddy_accepted: '{{buddyName}} accepted your buddy request.',
    settings: 'Notification settings', enabled: 'Reminders and buddy updates', enabledHint: 'Missed sessions, streak warnings and when your buddy trains.', maxPerDay: 'At most per day', quiet: 'Quiet hours', from: 'From', to: 'To'
  },
  coach: {
    title: 'Coach', intro: 'Ask about your training, technique or food. The coach sees your recent workouts, records and today’s food.', placeholder: 'Ask the coach…', send: 'Send', thinking: 'Thinking…',
    disclaimer: 'AI answers can be wrong. For pain or injury, see a professional.', clear: 'Clear conversation', clearConfirm: 'Delete the whole conversation?',
    prompts: ['How should I progress my bench press?', 'Build me a 3-day beginner plan', 'Is my protein enough today?', 'Why did my squat stall?']
  },
  settings: {
    title: 'Settings', account: 'Account', profile: 'Training profile', language: 'Language', units: 'Units', metric: 'Metric (kg)', imperial: 'Imperial (lb)', name: 'Name',
    password: 'Change password', currentPassword: 'Current password', newPassword: 'New password', passwordChanged: 'Password changed', saved: 'Saved',
    deleteAccount: 'Delete my account', deleteHint: 'This permanently deletes your account, workouts, food log and buddy data.', deleteConfirm: 'Type your password to delete your account', deleted: 'Account deleted'
  },
  admin: {
    title: 'Admin', users: 'Users', exercises: 'Exercise library', stats: { users: 'Users', workoutsThisWeek: 'Workouts this week', activePairs: 'Buddy pairs', exercises: 'Exercises' },
    search: 'Search by name or email', suspend: 'Suspend', reactivate: 'Reactivate', suspended: 'Suspended', active: 'Active', deleteUser: 'Delete account',
    deleteUserConfirm: 'Delete {{name}}’s account and all their data? This can’t be undone.', workouts_one: '{{count}} workout', workouts_other: '{{count}} workouts', admin: 'Admin',
    newExercise: 'New exercise', editExercise: 'Edit exercise', removeExercise: 'Remove from library', removeConfirm: 'Remove {{name}}? Workouts that already used it are kept.',
    name: 'Name (English)', nameFr: 'Name (French)', description: 'Description (English)', descriptionFr: 'Description (French)', videoUrl: 'YouTube link', joined: 'Joined {{date}}'
  },
  errors: { notFound: 'This page doesn’t exist.', goHome: 'Go to today' }
}
