# RECURSIVE

## Game Design Document --- Gameplay & MVP

**Version 0.1 · Document de cadrage · Hypothèses à équilibrer**

> **Concept :** un idle / clicker incrémental satirique dans lequel le
> joueur passe de développeur humain à architecte d'une entreprise
> automatisée, puis à une intelligence qui dépasse le monde du travail.
>
> **Périmètre choisi :** vision long terme esquissée, MVP précisément
> cadré autour des rôles Developer, Project Manager et CTO.

------------------------------------------------------------------------

# 1. Vision du jeu

Recursive est un incremental game présenté dans une interface inspirée
de Visual Studio Code. Le joueur produit du code, automatise
progressivement son travail à l'aide de plugins IA, développe des
pipelines de tickets et investit dans l'infrastructure. La satire
corporate accompagne une progression exponentielle où les métiers
deviennent progressivement obsolètes.

## Piliers de gameplay

-   **Progression incrémentale lisible :** chaque achat doit augmenter
    visiblement la production ou débloquer un nouveau système.
-   **Automatisation plutôt que microgestion :** les tickets, agents et
    connexions sont traités automatiquement.
-   **Interface diégétique :** le jeu ressemble à un IDE, les upgrades à
    des extensions/plugins et les événements à des logs.
-   **Paliers de progression marquants :** changement de rôle, prestige
    et nouvelles vues apportent des changements de contexte.
-   **Humour dystopique léger :** les statistiques d'emplois automatisés
    et les messages corporate ponctuent la progression.

## Public et expérience cible

Joueurs de clickers / idle games appréciant les nombres qui croissent,
les systèmes d'automatisation et une interface de gestion familière. Le
jeu doit rester compréhensible sans connaissance réelle du développement
logiciel.

# 2. Boucle de jeu

1.  Générer du **Code Output** (initialement par clics et production
    passive limitée).
2.  Le Code Output fait avancer automatiquement les tickets du pipeline
    de projet.
3.  Les tickets terminés génèrent de l'argent (**Money**) et contribuent
    aux statistiques de production.
4.  Dépenser Money dans des plugins : vitesse de frappe, autocomplétion,
    génération de code, agents, etc.
5.  Débloquer des vues et des technologies qui augmentent la production
    ou le rendement des tickets.
6.  Atteindre le seuil de Tech Points pour passer au rôle suivant
    (Project Manager puis CTO).
7.  Effectuer un **Project Prestige** lorsque le rendement du reset est
    avantageux : recommencer la boucle avec un bonus permanent.

Le clic reste utile au début, mais la progression doit rapidement
basculer vers une production passive automatisée. Les actions manuelles
sont simples : cliquer pour produire, acheter une amélioration,
déclencher un prestige.

# 3. Ressources et économie

  ------------------------------------------------------------------------
  Ressource         Obtention          Usage MVP         Reset
  ----------------- ------------------ ----------------- -----------------
  Money             Tickets terminés;  Acheter plugins   Reset au Project
                    revenu direct de   et upgrades       Prestige
                    départ                               

  Code Output       Clics, production  Faire progresser  Reset au Project
                    passive et plugins les tickets       Prestige

  Project Points    Project Prestige   Bonus permanents  Conservés
                    (calcul basé sur   de projet         
                    progression)                         

  Tech Points       Milestones de      Débloquer rôle et Règle à valider;
                    progression de     technologies CTO  proposition :
                    rôle / progression                   conservés lors du
                    CTO                                  prestige projet

  Jobs Automated    Cumul des          Statistique et    Jamais remis à
                    tickets/jobs       seuils de         zéro
                    traités et         déblocage futurs  
                    milestones                           
                    d'automatisation                     
  ------------------------------------------------------------------------

**Note d'équilibrage :** les valeurs numériques exactes, courbes de coût
et seuils sont volontairement paramétrables. Les premières sessions
doivent être équilibrées par playtests plutôt que figées dans ce
document.

# 4. Interface générale

-   **Barre supérieure persistante :** ressources, production par
    seconde, rôle actuel, barre de progression vers le prochain palier,
    Jobs Automated.
-   **Navigation latérale :** Editor, Agents, Project Management,
    Infrastructure, Corporate Strategy, Achievements; Time Loop apparaît
    verrouillé jusqu'au seuil endgame.
-   **Colonne Plugins à droite :** catalogue d'améliorations achetables.
    Les catégories peuvent varier selon la vue active.
-   **Panneau inférieur de l'Editor :** onglets Terminal, Project,
    Problems. Aucun bloc Achievements dans la vue Editor.
-   **Style :** interface dense mais lisible, inspirée de VS Code;
    l'interface est un habillage du jeu et non un IDE fonctionnel.

# 5. Vues de jeu

## 5.1 Editor --- vue de départ (MVP)

Zone centrale représentant un éditeur de code avec onglets. Chaque
upgrade de capacité peut débloquer davantage de fichiers/onglets
affichés en parallèle. Le code est décoratif et reflète le niveau
d'automatisation; le joueur ne doit pas écrire du code réel.

-   Zone editor : fichiers/onglets, Code Output, indicateur de
    production live.
-   Zone Project Pipeline : tickets visibles dans des colonnes de
    workflow; leur progression est automatique.
-   Panneau inférieur : Terminal (logs de production), Project (résumé
    workflow), Problems (bugs/debt technique).
-   Plugins initiaux : Manual Typing, Autocomplete, Code Snippets, AI
    Code Generation, Multi-file Support.

## 5.2 Agents --- MVP optionnel mais cadré

La vue est débloquée par l'achat du plugin **AI Orchestrator**. Elle
présente un graphe visuel automatique de l'équipe d'IA, sans édition
manuelle de connexions ni assignation individuelle de tickets.

-   **Orchestrator :** coordonne automatiquement les agents; son niveau
    augmente la capacité d'agents contrôlés.
-   **Rôles MVP proposés :** Dev et Test. Review/Performance/Deploy sont
    réservés à une extension post-MVP.
-   **Dev Agents :** contribuent à la progression des tickets In
    Progress.
-   **Test Agents :** contribuent aux tickets en Test.
-   Connexions, affectations et synergies sont générées et calculées
    automatiquement.
-   Colonne Agent Technologies : capacité Orchestrator, vitesse Dev,
    vitesse Test, efficacité globale et bonus de pipeline.
-   Graphe = visualisation de la puissance et de la composition; il ne
    constitue pas un puzzle d'optimisation.

## 5.3 Project Management --- MVP

Vue consacrée aux technologies du pipeline, et non à la gestion manuelle
des tickets. Les tickets restent visibles dans l'Editor.

-   Workflow initial : `Todo → In Progress → Done`.
-   Une technologie débloque la colonne Test :
    `Todo → In Progress → Test → Done`.
-   Chaque étape/technologie peut appliquer un multiplicateur aux gains
    de tickets ou au rendement du pipeline.
-   Upgrades : Workflow Efficiency, Automated QA, Parallel Sprints,
    Ticket Value.
-   Project Points gagnés via Project Prestige achètent des bonus
    persistants dans cette vue.

## 5.4 Infrastructure --- MVP (vue CTO)

Vue de capacité technique : System Health et upgrades de compute. Le
système est abstrait pour rester clicker-friendly.

-   Indicateurs visuels : Compute Capacity, System Health, Throughput,
    Cloud Efficiency.
-   Upgrades : Cloud Servers, GPU Cluster, Auto Scaling, Cooling/Energy
    Efficiency.
-   Effets principalement multiplicatifs sur Code Output, agents ou
    rendement global.
-   Pas de simulation de réseau, d'incidents complexes ni de placement
    de serveurs dans le MVP.

## 5.5 Corporate Strategy, Achievements et Time Loop

Ces vues existent dans la vision globale, mais ne sont pas incluses dans
le périmètre jouable MVP.

-   **Corporate Strategy (post-MVP) :** départements, automatisation RH,
    acquisitions et multiplicateurs corporate; associée au rôle CEO.
-   **Achievements :** liste de succès et milestones. Dans le MVP, peut
    être limitée à quelques succès simples ou reportée.
-   **Time Loop (endgame) :** prestige temporel déclenché après un seuil
    massif de Jobs Automated; reset général et Time Loop Points.

# 6. Rôles et progression long terme

  -----------------------------------------------------------------------
  Rôle                    Systèmes / vue associée Statut de design
  ----------------------- ----------------------- -----------------------
  Developer               Editor, plugins de      MVP détaillé
                          code, premiers tickets  

  Project Manager         Project Management,     MVP détaillé
                          workflow et ticket      
                          multipliers             

  CTO                     Infrastructure,         MVP détaillé
                          compute, agents et Tech 
                          Points                  

  CEO                     Corporate Strategy,     Vision long terme
                          départements,           
                          automatisation          
                          organisationnelle       

  AI Governor / AI        Orchestration à grande  Vision long terme
  Overlord                échelle, autonomie      
                          avancée                 

  Post-human intelligence Progression au-delà de  Vision long terme
                          l'entreprise et         
                          prestige temporel       
  -----------------------------------------------------------------------

Les seuils précis de rôle sont des milestones à balancer. Chaque
changement de rôle doit être accompagné d'un feedback narratif et d'une
nouvelle mécanique/vue, pas seulement d'un changement de titre.

# 7. Prestiges

## Project Prestige --- MVP

-   Le joueur choisit de reset la progression de run après avoir atteint
    une production suffisante.
-   Money et Code Output de run sont remis à zéro; le contenu exact
    reset/conservé doit être codifié dans une table de reset.
-   Le prestige attribue Project Points selon une formule croissante
    basée sur la progression atteinte.
-   Project Points achètent des bonus permanents (ex. : multiplicateur
    initial, réduction des coûts, accélération de workflow).
-   Un aperçu du gain avant confirmation et un bouton de confirmation
    sont requis.

## Corporate Prestige et Time Loop --- hors MVP

Le Corporate Prestige reset les couches liées à l'entreprise et accorde
Corporate Points. Le Time Loop est un prestige endgame qui remet à zéro
le parcours général et accorde Time Loop Points. Ces deux systèmes sont
documentés au niveau conceptuel seulement.

# 8. Bugs / Problems

Les bugs et la dette technique constituent des debuffs légers, pas des
blocages. Le MVP peut simuler un nombre de Problems et un impact réduit
sur la production.

-   Des tickets ou upgrades peuvent générer des Problems à un rythme
    contrôlé.
-   Un plugin de Debugging / AI Fixer réduit les Problems ou leur
    pénalité.
-   Le joueur ne doit pas être forcé à cliquer individuellement sur
    chaque bug.
-   Éviter les cascades de pénalités qui annulent la progression idle.

# 9. MVP --- périmètre clair

## Inclus dans le MVP

-   Une boucle jouable de bout en bout : production → tickets → argent →
    upgrades → milestone de rôle → prestige projet.
-   Rôles Developer, Project Manager et CTO avec transitions de
    progression.
-   Editor complet au niveau UI : onglets, code décoratif, pipeline de
    tickets, panneau Terminal/Project/Problems.
-   Project Management avec workflow Todo/In Progress/Done et déblocage
    Test.
-   Infrastructure avec quelques upgrades de compute et indicateurs
    System Health abstraits.
-   Agents : Orchestrator et agents Dev/Test, affectation et graphe
    entièrement automatiques (peut être livré en phase MVP-2 si la
    portée doit être réduite).
-   Plugins achetables, niveaux d'upgrade, coûts croissants et effets.
-   Project Prestige avec gain Project Points, reset explicite et
    quelques bonus permanents.
-   Sauvegarde locale et reprise de partie.
-   Simulation idle avec delta-time, production hors ligne limitée ou
    simple (décision technique à prendre).
-   Jobs Automated cumulatif et un petit ensemble de milestones.

## Exclus du MVP

-   CEO et Corporate Strategy jouables.
-   Corporate Prestige et Time Loop Prestige jouables.
-   Rôles agents Review, Performance, Deploy, meta-orchestrators et
    auto-réplication.
-   Optimisation manuelle du graphe, assignation manuelle des tickets ou
    micromanagement d'agents.
-   Économie multi-ressources complexe, événements aléatoires punitifs,
    compétition en ligne, cloud save et analytics avancés.
-   Éditeur de code réellement exécutable.

## Critères d'acceptation MVP

-   Un nouveau joueur comprend en quelques minutes comment produire et
    acheter sa première amélioration.
-   Les tickets avancent automatiquement quand le joueur possède
    suffisamment de Code Output.
-   Chaque achat affiche clairement son coût et son effet.
-   Les rôles Project Manager et CTO se débloquent via une condition
    explicite, visible et atteignable.
-   Le Project Prestige affiche le gain estimé et applique correctement
    la table de reset.
-   La sauvegarde restaure les ressources, upgrades, rôles, progression
    des tickets et statistiques cumulatives.
-   Les nombres très élevés sont affichés lisiblement (notation
    scientifique / formats adaptés) sans overflow JavaScript.

# 10. Direction d'équilibrage (provisoire)

Le jeu doit privilégier une courbe d'accélération régulière avec des
achats fréquents au début et des décisions de prestige plus espacées
ensuite. Les nombres et coefficients ci-dessous sont des paramètres de
tuning, pas des valeurs définitives.

  -----------------------------------------------------------------------
  Paramètre                           Intention
  ----------------------------------- -----------------------------------
  Coût d'upgrade                      Croissance exponentielle contrôlée;
                                      achat suivant visible et
                                      anticipable.

  Production                          Additive à bas niveau,
                                      multiplicative via plugins et
                                      technologies.

  Tickets                             Quantité et difficulté progressent
                                      avec les milestones; progression
                                      automatique.

  Prestige                            Le gain doit créer un saut
                                      perceptible dans la run suivante.

  Offline                             Rattrapage plafonné pour ne pas
                                      rendre l'activité active inutile.

  Jobs Automated                      Compteur cumulatif indépendant des
                                      resets de run.
  -----------------------------------------------------------------------

# 11. Proposition d'architecture technique

Stack pressentie : TypeScript + `break_eternity.js` pour les ressources
et calculs à très grands nombres. Framework UI non décidé
(React/Svelte/Vue à sélectionner).

-   Séparer simulation du jeu (domain/game state) et UI.
-   Utiliser des données déclaratives pour les upgrades : `id`, nom,
    coût, effet, prérequis, catégorie, max level éventuel.
-   Centraliser les formules de production, coût, tickets, rôle et
    prestige dans des modules testables.
-   Le temps de simulation prend un delta en secondes; éviter une
    logique gameplay dépendante exclusivement du rendu UI.
-   Définir un format de sauvegarde versionné et une migration simple.
-   Ne pas mélanger Decimal/Break Eternity et Number : utiliser Number
    seulement pour petits paramètres (delta, UI, indices) et Decimal
    pour quantités de jeu.
-   Prévoir des tests unitaires pour achat, tick de production,
    progression ticket, reset et calcul de prestige.

# 12. Décisions restant ouvertes

-   Framework UI et outil de bundling.
-   Clic manuel : production directe de Code Output, Money, ou
    accélération temporaire ?
-   Tech Points : source précise, seuils et règles de conservation au
    prestige.
-   Agents dans le premier MVP ou dans une étape MVP-2; la conception
    est définie mais représente un surcroît d'interface/systèmes.
-   Progression hors ligne : durée maximale et coefficient.
-   Formule de Project Points et table exacte de reset.
-   Nombre de fichiers/onglets initial et upgrades de capacité.
-   Balancing des coûts, rendements, cadence des tickets et durée cible
    de première run.

# 13. Roadmap de réalisation suggérée

  -----------------------------------------------------------------------
  Étape                               Livrable
  ----------------------------------- -----------------------------------
  Prototype core                      Ressources, tick, clic, un upgrade,
                                      production passive.

  MVP Editor                          UI VS Code-like, tickets
                                      automatiques, terminal logs,
                                      Problems basiques.

  MVP progression                     Project Management, rôles
                                      Developer/PM/CTO, milestones.

  MVP Infrastructure                  System Health abstrait, upgrades de
                                      compute.

  MVP Agents / MVP-2                  Orchestrator, Dev/Test agents,
                                      graph auto, technologies agents.

  Prestige & save                     Project Prestige, Project Points,
                                      reset, sauvegarde versionnée.

  Balancing & polish                  Tuning, feedbacks, onboarding,
                                      responsive layout, tests.
  -----------------------------------------------------------------------

# Annexe --- résumé des vues

  -----------------------------------------------------------------------
  Vue                     Description             MVP
  ----------------------- ----------------------- -----------------------
  Editor                  Éditeur décoratif à     Oui
                          onglets, production,    
                          tickets et panneau bas  

  Agents                  Graphe d'agents auto;   Oui ou MVP-2
                          orchestration et        
                          spécialisation          

  Project Management      Technologies de         Oui
                          workflow et             
                          multiplicateurs de      
                          tickets                 

  Infrastructure          Capacité compute,       Oui
                          System Health,          
                          technologies CTO        

  Corporate Strategy      Départements et         Non
                          automatisation          
                          corporate               

  Achievements            Succès et milestones    Partiel / plus tard
                          cumulés                 

  Time Loop               Prestige endgame et     Non
                          bonus temporels         
  -----------------------------------------------------------------------
