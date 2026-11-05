export default {
  app: { name: 'Workout Buddy' },
  common: {
    save: 'Enregistrer', saving: 'Enregistrement…', cancel: 'Annuler', delete: 'Supprimer', edit: 'Modifier', close: 'Fermer', back: 'Retour', retry: 'Réessayer',
    loading: 'Chargement…', search: 'Rechercher', add: 'Ajouter', done: 'Terminé', confirm: 'Confirmer', remove: 'Retirer', rename: 'Renommer', start: 'Commencer',
    errorGeneric: 'Une erreur est survenue. Réessaie.', errorNetwork: 'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.',
    kcal: 'kcal', reps: 'reps', sets: 'séries', set: 'Série', none: 'Rien pour l’instant', optional: 'facultatif', today: 'Aujourd’hui', yes: 'Oui', no: 'Non'
  },
  nav: { today: 'Aujourd’hui', train: 'Séance', progress: 'Progrès', buddy: 'Binôme', more: 'Plus', nutrition: 'Nutrition', library: 'Exercices', coach: 'Coach', notifications: 'Notifications', settings: 'Réglages', admin: 'Admin', history: 'Historique' },
  auth: {
    tagline: 'Note tes séances, vois tes progrès et entraîne-toi avec quelqu’un qui te motive à revenir.',
    createAccount: 'Créer un compte', haveAccount: 'J’ai déjà un compte', login: 'Se connecter', loggingIn: 'Connexion…', register: 'Créer le compte', registering: 'Création du compte…',
    email: 'E-mail', password: 'Mot de passe', passwordHint: 'Au moins 8 caractères', name: 'Prénom', noAccount: 'Nouveau ici ?', signUp: 'Créer un compte', alreadyHave: 'Déjà un compte ?',
    welcomeBack: 'Content de te revoir', startTitle: 'On configure ton compte', logout: 'Se déconnecter'
  },
  onboarding: {
    title: 'Ton profil d’entraînement', intro: 'Il permet à l’app de te proposer des progressions et de te trouver un binôme. Tu peux le modifier à tout moment.',
    goal: 'Ton objectif principal', experience: 'Expérience', days: 'Jours où tu prévois de t’entraîner', gym: 'Où tu t’entraînes', gymPlaceholder: 'ex. Basic-Fit La Défense, ou Maison',
    buddy: 'Me trouver un binôme', buddyHint: 'Les personnes qui cherchent un binôme voient ton prénom, ton objectif et ton niveau. Rien d’autre n’est partagé tant que vous n’êtes pas d’accord tous les deux.',
    calories: 'Objectif calorique quotidien', caloriesHint: 'Laisse vide si tu ne suis pas ton alimentation.', finish: 'Enregistrer le profil'
  },
  goal: { build_muscle: 'Prendre du muscle', lose_fat: 'Perdre du gras', get_stronger: 'Gagner en force', stay_fit: 'Rester en forme' },
  level: { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' },
  levelHint: { beginner: 'Moins d’un an d’entraînement régulier', intermediate: '1 à 3 ans', advanced: 'Plus de 3 ans' },
  muscle: { chest: 'Pectoraux', back: 'Dos', shoulders: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', legs: 'Jambes', glutes: 'Fessiers', core: 'Abdos', full_body: 'Corps entier', cardio: 'Cardio' },
  equipment: { barbell: 'Barre', dumbbell: 'Haltères', machine: 'Machine', cable: 'Poulie', bodyweight: 'Poids du corps', kettlebell: 'Kettlebell', band: 'Élastique', other: 'Autre' },
  today: {
    seeAll: 'Voir les {{count}}', streakUnit_one: 'séance d’affilée', streakUnit_other: 'séances d’affilée', workoutsUnit_one: 'séance', workoutsUnit_other: 'séances',
    hello: 'Salut {{name}}', weekBar: 'Cette semaine', streak_one: 'Série de {{count}} séance', streak_other: 'Série de {{count}} séances', noStreak: 'Lance ta série aujourd’hui',
    plannedToday: 'Aujourd’hui, c’est entraînement.', trainedToday: 'Séance faite aujourd’hui. Bien joué.', restDay: 'Jour de repos. La récupération compte aussi.', nextSession: 'Prochaine séance : {{day}}',
    startWorkout: 'Commencer une séance', resume: 'Reprendre la séance', suggestions: 'Prêt à progresser', calories: 'Alimentation du jour', caloriesLeft: 'Encore {{count}} kcal', caloriesOver: '{{count}} kcal en trop',
    noTarget: 'Pas d’objectif calorique', logFood: 'Ajouter un aliment', buddyCard: 'Ton binôme', findBuddy: 'Trouver un binôme', findBuddyHint: 'Quelqu’un de ta salle, avec un objectif et un planning proches.',
    weekStats: '7 derniers jours', workouts_one: '{{count}} séance', workouts_other: '{{count}} séances', volume: '{{v}} soulevés', plateaus: 'Exercices qui stagnent',
    plateauHint: 'Pas de progrès depuis {{count}} séances. Change les répétitions, le repos ou l’ordre des exercices.', setupProfile: 'Termine ton profil pour planifier ta semaine'
  },
  suggestion: {
    title: '{{name}}', body: 'Tu as réussi {{current}} deux fois de suite. Essaie {{next}} la prochaine fois.', accept: 'Accepter', adjust: 'Ajuster', dismiss: 'Pas maintenant',
    accepted: 'Nouvel objectif enregistré', dismissed: 'Suggestion ignorée', adjustTitle: 'Ajuste ton prochain objectif', newTarget: 'Prochain objectif'
  },
  train: {
    title: 'Séance', empty: 'Séance libre', emptyHint: 'Ajoute les exercices au fur et à mesure', templates: 'Tes modèles', noTemplates: 'Aucun modèle pour l’instant. Termine une séance et enregistre-la comme modèle pour la relancer en un geste.',
    exercises_one: '{{count}} exercice', exercises_other: '{{count}} exercices', renameTemplate: 'Renommer le modèle', deleteTemplate: 'Supprimer ce modèle ?', deleteTemplateHint: 'Les séances déjà enregistrées avec ce modèle sont conservées.',
    templateName: 'Nom du modèle', history: 'Historique des séances', inProgress: 'Une séance est en cours'
  },
  workout: {
    untitled: 'Séance', addExercise: 'Ajouter un exercice', addSet: 'Ajouter une série', finish: 'Terminer la séance', finishing: 'Enregistrement de la séance…', discard: 'Abandonner la séance',
    discardConfirm: 'Abandonner cette séance ? Rien ne sera enregistré.', removeExercise: 'Retirer l’exercice', lastTime: 'La dernière fois', target: 'Objectif', noSets: 'Aucune série',
    weight: 'Charge', reps: 'Reps', rest: 'Repos', restTimer: 'Minuteur de repos', restDone: 'Repos terminé. Série suivante !', skip: 'Passer', elapsed: 'Durée', emptyTitle: 'Ajoute ton premier exercice',
    emptyHint: 'Choisis dans la bibliothèque. Tu peux noter tes séries tout de suite.', shareWithBuddy: 'Partager cette séance avec mon binôme', finishTitle: 'Terminer la séance ?',
    nameLabel: 'Nom', summary: 'Séance enregistrée', newRecord: 'Nouveau record personnel', newRecords: 'Nouveaux records personnels', duration: '{{count}} min', saveTemplate: 'Enregistrer comme modèle',
    templateSaved: 'Modèle enregistré', backHome: 'Retour à aujourd’hui', setsCount: '{{count}} séries', editSet: 'Modifier la série', needOneSet: 'Note au moins une série avant de terminer',
    pickExercise: 'Choisis un exercice', searchExercises: 'Rechercher un exercice', nothingFound: 'Aucun exercice trouvé. Essaie un autre mot ou un autre filtre.'
  },
  history: { title: 'Historique des séances', empty: 'Aucune séance pour l’instant. Tes séances terminées s’afficheront ici, de la plus récente à la plus ancienne.', shared: 'Partagée avec ton binôme', private: 'Privée', deleteConfirm: 'Supprimer cette séance de ton historique ?' },
  progress: {
    title: 'Progrès', records: 'Records personnels', exercises: 'Tes exercices', empty: 'Termine une séance pour voir tes progrès ici.', chart: 'Courbe de progression',
    metric: { topWeightKg: 'Charge max', estimatedOneRepMaxKg: '1RM estimé', volumeKg: 'Volume' }, noData: 'Pas encore de données pour cet exercice. Fais-le en séance et ta courbe commence ici.',
    best: 'Record', e1rm: '1RM est.', plateau: 'Stagnation', plateauLong: 'Pas de progrès depuis {{count}} séances', sessions_one: '{{count}} séance', sessions_other: '{{count}} séances', currentTarget: 'Objectif actuel', last: 'Dernière fois {{when}}'
  },
  library: { title: 'Exercices', all: 'Tous', search: 'Rechercher par nom', muscle: 'Groupe musculaire', equipment: 'Matériel', count_one: '{{count}} exercice', count_other: '{{count}} exercices', video: 'Vidéo de démonstration', watchOnYoutube: 'Chercher la démo sur YouTube', howTo: 'Comment le faire', addToWorkout: 'Ajouter à ma séance' },
  nutrition: {
    title: 'Nutrition', today: 'Aujourd’hui', addFood: 'Ajouter un aliment', searchPlaceholder: 'Cherche un aliment, ex. yaourt grec', searchHint: 'Données Open Food Facts', per100: 'pour 100 g',
    quantity: 'Quantité (g)', manual: 'Ajouter à la main', manualTitle: 'Ajouter un aliment à la main', foodName: 'Aliment', calories: 'Calories', protein: 'Protéines', carbs: 'Glucides', fat: 'Lipides',
    logged: 'Ajouté à aujourd’hui', empty: 'Rien de noté aujourd’hui. Ajoute ton premier repas pour voir ton total.', week: '7 derniers jours', target: 'sur {{count}} kcal', noResults: 'Aucun aliment trouvé. Essaie un autre mot ou ajoute-le à la main.', deleteConfirm: 'Retirer cet aliment ?'
  },
  buddy: {
    title: 'Binôme', candidates: 'Binômes suggérés', noCandidates: 'Personne ne correspond pour l’instant. Reviens bientôt, de nouvelles personnes arrivent chaque semaine.', optInTitle: 'La recherche de binôme est désactivée',
    optInBody: 'Active-la pour voir les personnes avec un objectif, un niveau et un planning proches. Elles ne voient que ton prénom, ton objectif et ton niveau tant que vous n’êtes pas d’accord tous les deux.', turnOn: 'Activer la recherche de binôme',
    match: '{{percent}} % de compatibilité', sameGoal: 'Même objectif', sameLevel: 'Même niveau', sameGym: 'Même salle', sharedDays_one: '{{count}} jour en commun', sharedDays_other: '{{count}} jours en commun',
    send: 'Envoyer une demande', sent: 'Demande envoyée', requests: 'Demandes', incoming: '{{name}} veut s’entraîner avec toi', outgoing: 'En attente de {{name}}', accept: 'Accepter', decline: 'Refuser', cancelRequest: 'Annuler',
    yourBuddy: 'Ton binôme', since: 'Binômes depuis le {{date}}', yourStreak: 'Toi', theirStreak: '{{name}}', streakUnit: 'série', sharedWorkouts: 'Séances partagées', noShared: '{{name}} n’a pas encore partagé de séance.',
    end: 'Mettre fin au binôme', endConfirm: 'Mettre fin au binôme avec {{name}} ? Cette personne perd immédiatement l’accès à tes séances partagées.', ended: 'Binôme terminé', needProfile: 'Configure d’abord ton profil d’entraînement.'
  },
  notifications: {
    title: 'Notifications', empty: 'Tu es à jour.', markAll: 'Tout marquer comme lu',
    missed_session: 'Tu as manqué ta séance du {{date}}. Une séance aujourd’hui et tu es de retour.', streak_risk: 'Ta série de {{streak}} séances s’arrête aujourd’hui si tu ne t’entraînes pas.',
    buddy_workout: '{{buddyName}} vient de terminer une séance. À toi ?', buddy_request: '{{fromName}} t’a envoyé une demande de binôme.', buddy_accepted: '{{buddyName}} a accepté ta demande de binôme.',
    settings: 'Réglages des notifications', enabled: 'Rappels et nouvelles du binôme', enabledHint: 'Séances manquées, série en danger et séances de ton binôme.', maxPerDay: 'Au maximum par jour', quiet: 'Heures calmes', from: 'De', to: 'À'
  },
  coach: {
    title: 'Coach', intro: 'Pose tes questions sur ton entraînement, la technique ou l’alimentation. Le coach voit tes séances récentes, tes records et ce que tu as mangé aujourd’hui.', placeholder: 'Demande au coach…', send: 'Envoyer', thinking: 'Réflexion…',
    disclaimer: 'Les réponses de l’IA peuvent être fausses. En cas de douleur ou de blessure, consulte un professionnel.', clear: 'Effacer la conversation', clearConfirm: 'Supprimer toute la conversation ?',
    prompts: ['Comment progresser au développé couché ?', 'Fais-moi un programme débutant sur 3 jours', 'Ai-je assez de protéines aujourd’hui ?', 'Pourquoi mon squat stagne ?']
  },
  settings: {
    title: 'Réglages', account: 'Compte', profile: 'Profil d’entraînement', language: 'Langue', units: 'Unités', metric: 'Métrique (kg)', imperial: 'Impérial (lb)', name: 'Prénom',
    password: 'Changer le mot de passe', currentPassword: 'Mot de passe actuel', newPassword: 'Nouveau mot de passe', passwordChanged: 'Mot de passe modifié', saved: 'Enregistré',
    deleteAccount: 'Supprimer mon compte', deleteHint: 'Supprime définitivement ton compte, tes séances, ton suivi alimentaire et tes données de binôme.', deleteConfirm: 'Saisis ton mot de passe pour supprimer ton compte', deleted: 'Compte supprimé'
  },
  admin: {
    title: 'Admin', users: 'Utilisateurs', exercises: 'Bibliothèque d’exercices', stats: { users: 'Utilisateurs', workoutsThisWeek: 'Séances cette semaine', activePairs: 'Binômes', exercises: 'Exercices' },
    search: 'Rechercher par nom ou e-mail', suspend: 'Suspendre', reactivate: 'Réactiver', suspended: 'Suspendu', active: 'Actif', deleteUser: 'Supprimer le compte',
    deleteUserConfirm: 'Supprimer le compte de {{name}} et toutes ses données ? C’est définitif.', workouts_one: '{{count}} séance', workouts_other: '{{count}} séances', admin: 'Admin',
    newExercise: 'Nouvel exercice', editExercise: 'Modifier l’exercice', removeExercise: 'Retirer de la bibliothèque', removeConfirm: 'Retirer {{name}} ? Les séances qui l’utilisent sont conservées.',
    name: 'Nom (anglais)', nameFr: 'Nom (français)', description: 'Description (anglais)', descriptionFr: 'Description (français)', videoUrl: 'Lien YouTube', joined: 'Inscrit le {{date}}'
  },
  errors: { notFound: 'Cette page n’existe pas.', goHome: 'Aller à aujourd’hui' }
}
