# ⚔️ Héros du Quotidien

Une application mobile (PWA) pour prendre de bonnes habitudes et réduire les mauvaises, sous forme de jeu de rôle rétro.
Ton héros en pixel art gagne de l'XP, monte en niveau et change d'apparence (du Vagabond à la Légende) quand tu tiens tes habitudes. Tes craquages et tes oublis lui coûtent des points de vie.

- 100 % hors ligne, sans serveur ni compte : les données restent sur ton téléphone.
- Sauvegarde et restauration par fichier JSON.
- Hébergement gratuit sur GitHub Pages.

---

## Fonctionnalités (V1)

| | |
|---|---|
| **Logue en 1 tap** | Un tap valide une habitude oui/non, ajoute +N à une quantité ou compte un craquage. Un appui long (ou ✎) permet de saisir une valeur exacte. Le bouton « Annuler » apparaît après chaque action. |
| **Bonnes habitudes** | Suivi oui/non ou en quantité (verres, pages…). Fréquence : tous les jours, certains jours, X fois par semaine, ou libre. Trois niveaux de difficulté. |
| **Objectifs annuels** | Par exemple 6 000 pages ou 20 livres en 2026, avec une barre de progression, l'avance ou le retard sur le rythme, et une projection de fin d'année. |
| **Mauvaises habitudes** | Soit chaque craquage compte, soit une limite par jour est tolérée. Trois niveaux de gravité. Chaque journée sans craquer rapporte de l'XP. |
| **Correction de la veille** | Onglet Jour → Hier : tout est recalculé. |
| **Progression** | XP, niveaux, PV, K.O., or, jokers, 8 stades d'évolution du héros. |
| **Intégration progressive** | 3 emplacements d'habitudes au départ, d'autres se débloquent avec les niveaux. Une habitude est marquée ⚓ « ancrée » à 80 % de réussite sur 21 jours. |
| **Marché** | Tu crées tes propres récompenses réelles (« Resto = 500 or ») et tu les achètes avec l'or gagné. |
| **Statistiques** | Séries et records, taux de réussite sur 7 et 30 jours, calendrier des 5 dernières semaines, journal de bord. |

## Règles du jeu

| Action | Effet |
|---|---|
| Bonne habitude validée | +10 / 20 / 30 XP (facile / moyenne / difficile), +2 PV |
| Bonus de série | ×1,1 dès 7, ×1,25 dès 30, ×1,5 dès 100 réussites d'affilée (quêtes hebdo : 2 / 5 / 15 semaines) |
| Journée parfaite (toutes les quêtes du jour, aucun excès) | +15 XP, +10 PV |
| Journée sans craquer une mauvaise habitude | +5 XP par habitude (avec bonus de série) |
| Quête du jour manquée (comptée à minuit) | −3 / −5 / −7 PV, série remise à 0 (pénalité réduite si quantité partielle) |
| Quête hebdo non atteinte (vérifiée le dimanche) | même pénalité, par séance manquante |
| Craquage (au-delà de la limite tolérée) | −5 / −10 / −15 PV (légère / moyenne / forte) |
| 0 PV → **K.O.** | perte de l'XP du niveau en cours (jamais d'un niveau), retour à 50 PV |
| 7 journées parfaites d'affilée | +1 joker (2 max) : il annule automatiquement les pénalités d'un jour manqué et protège les séries |
| Or | ½ pièce par XP gagnée, plus 10 × niveau à chaque montée de niveau |
| Niveau n → n+1 | 50 + 25 × n XP |
| Emplacements | 3 au départ, +1 aux niveaux 3, 6, 10, 15, 20, puis tous les 5 niveaux (les suivis « libres » n'en prennent pas) |

> Rien n'est stocké en dur : XP, PV, or et séries sont **recalculés** à partir de tes logs à chaque ouverture. C'est pourquoi annuler, corriger la veille ou importer une sauvegarde donne toujours un résultat cohérent. Conséquence : modifier la difficulté ou la fréquence d'une habitude recalcule aussi son passé.

---

## 1. Lancer l'app en local

L'app est en HTML/CSS/JavaScript pur, sans étape de build. Il suffit d'un petit serveur web, car les modules JavaScript et le service worker ne fonctionnent pas en ouvrant directement le fichier.

```bash
cd heros-du-quotidien
python3 -m http.server 8000
```

Ouvre ensuite <http://localhost:8000>.

Autre option si tu as Node.js : `npx serve .`

**Tester sur ton iPhone pendant le développement** : ordinateur et téléphone sur le même Wi-Fi, ouvre `http://<IP-de-ton-ordi>:8000` dans Safari. Le mode hors ligne et l'installation demandent du HTTPS (ou `localhost`). Pour les tester sur le téléphone, passe par GitHub Pages.

**Tests du moteur de jeu** (Node.js 18 ou plus) :

```bash
npm test
```

## 2. Mettre en ligne sur GitHub Pages (gratuit)

1. Crée un dépôt sur GitHub, par exemple `heros-du-quotidien` (public, ou privé avec un compte GitHub Pro).
2. Pousse le code :
   ```bash
   git remote add origin https://github.com/<ton-pseudo>/heros-du-quotidien.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : « Deploy from a branch »**, branche `main`, dossier `/ (root)`, puis **Save**.
4. Après une ou deux minutes, l'app est en ligne sur `https://<ton-pseudo>.github.io/heros-du-quotidien/`.

Tous les chemins sont relatifs, donc l'app marche telle quelle dans un sous-dossier GitHub Pages.

### Publier une mise à jour

1. Modifie le code.
2. **Change la constante `VERSION` dans `sw.js`** (par exemple `v1.0.1`). Sans ça, les téléphones garderont l'ancienne version en cache.
3. Pousse sur `main`. Sur le téléphone, ferme puis rouvre l'app (deux fois si besoin) pour récupérer la nouvelle version.

## 3. Installer l'app sur ton iPhone

1. Ouvre l'URL GitHub Pages dans **Safari**. Chrome ne permet pas l'installation sur iPhone.
2. Touche le bouton **Partager** (carré avec une flèche ↑).
3. Choisis **« Sur l'écran d'accueil »**, puis **Ajouter**.
4. Lance l'app depuis l'icône : elle s'ouvre en plein écran et fonctionne hors ligne.

Sur Android : Chrome → menu ⋮ → **« Installer l'application »**.

## 4. Sauvegarder ses données ⚠️

Les données sont stockées **uniquement dans le téléphone** (`localStorage`). Sur iPhone, elles sont liées à l'app installée : si tu supprimes l'icône ou effaces les données de Safari, elles disparaissent.

- **Exporter** : Options → 💾 Exporter. Sur iPhone, la feuille de partage s'ouvre : choisis **« Enregistrer dans Fichiers »** (iCloud Drive par exemple).
- **Importer** : Options → 📂 Importer, puis choisis le fichier `.json`. Il **remplace** les données actuelles.
- Un bandeau te rappelle de sauvegarder si ta dernière sauvegarde date de plus de 7 jours.

Le fichier sert aussi à **changer de téléphone**, ou à passer de Safari à l'app installée : ce sont deux espaces de stockage séparés sur iPhone.

---

## Structure du projet

```
index.html              Page unique de l'app
manifest.webmanifest    Métadonnées d'installation (nom, icônes, couleurs)
sw.js                   Service worker : cache hors ligne
css/style.css           Style rétro pixel
js/app.js               Interface (écrans, formulaires, interactions)
js/engine.js            Règles du jeu : XP, PV, séries, jokers, niveaux (sans dépendance au navigateur)
js/sprite.js            Héros en pixel art 24×24, 8 stades d'évolution
js/store.js             Stockage local, export / import JSON
js/dates.js             Gestion des jours (la journée se termine à minuit)
fonts/                  Polices pixel « Press Start 2P » et « VT323 » (licence SIL OFL)
icons/                  Icônes de l'app
tests/                  Tests du moteur (node --test)
```

Pour rééquilibrer le jeu, tous les chiffres sont regroupés en haut de `js/engine.js` (`DIFFICULTES`, `GRAVITES`, `REGLES`, `STADES`).

## Idées pour les versions suivantes

- Rappels et notifications (les notifications web sont possibles sur iPhone depuis iOS 16.4, uniquement pour une app installée)
- Mode vacances ou maladie (mettre les pénalités en pause)
- Badges et succès, quêtes et défis de la semaine
- Attributs RPG (Force, Esprit, Santé…) liés aux catégories d'habitudes
- Graphiques plus détaillés, notes ou journal quotidien
- Historique des modifications d'une habitude (pour ne pas recalculer son passé)
- Synchronisation entre appareils

## Licences

- Code : libre d'usage pour ton projet personnel.
- Polices Press Start 2P et VT323 : SIL Open Font License 1.1 (voir `fonts/OFL-*.txt`).
