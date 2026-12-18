# Venta / Boneco / Stadler Form

Pilotez vos humidificateurs et purificateurs d'air Venta, Boneco et Stadler Form depuis Gladys, via le cloud des constructeurs.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Venta / Boneco / Stadler Form** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe du compte de votre application Venta / Boneco / Stadler Form. L'URL de l'API et l'intervalle de rafraîchissement (2 minutes par défaut) se changent rarement. Cliquez sur **Tester la connexion**, puis lancez une recherche d'appareils : chaque appareil devient un périphérique.

## Appareils

Chaque appareil expose : marche/arrêt, mode (manuel, automatique, nuit), vitesse du ventilateur, humidité, température et, pour les purificateurs, les PM2.5. Seul le cloud est utilisé (pas de connexion locale).

## Scènes et tableaux de bord

**Déclencheurs** : réservoir d'eau vide, filtre à remplacer, appareil hors ligne. **Actions** : allumer ou éteindre un appareil, changer le mode, actualiser les appareils. **Widget** _Appareils d'air_ : humidité en direct, état de chaque appareil et bouton d'actualisation.

> Remarque : les constructeurs ne publient pas d'API officielle ; voir le README du dépôt pour les hypothèses retenues.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-venta-boneco-stadler-form/issues).
