# Checklister en VR

Entraînement et Révision dans le casque (Pimax Crystal Light), directement depuis la page de Checklister, avec les mêmes profils et checklists.

## Lancer
1. Ouvre Pimax Play et branche le casque.
2. Ouvre https://stehlp.github.io/Checklister/ dans **Chrome** ou **Edge** sur ce PC (pas Firefox).
3. Bouton **🥽 VR** en haut de la page. La première fois, choisis un profil GROB 120A et entre son mot de passe ; le navigateur le retient ensuite.
4. Bouton **🥽 VR** de nouveau si la fenêtre s'est fermée, puis **Entrer en VR**.

Seul le Grob 120 a un cockpit 3D : le SR20 ne marche pas en VR.

## Commandes
| | Manettes | Sans manette |
|---|---|---|
| Actionner | bout du doigt sur la commande + gâchette ; de loin : bouton du majeur maintenu (un trait apparaît) + gâchette | tête (ou souris) / clic ou Entrée |
| Étape ESPACE | A ou X | barre d'espace |
| Recentrer la vue | B ou Y | C |
| Recentrer la souris | | clic molette |
| Ajuster le siège | stick droit : avancer, reculer, côtés ; stick gauche : monter, descendre | flèches, Page ↑ ↓ |
| Déplacer le panneau | gâchette maintenue sur la barre « Déplacer le panneau » | clic maintenu sur cette barre |
| Menu | bouton du panneau | M |
| Zones, Indice, CL suivante | boutons du panneau | boutons du panneau |
| Revenir en place droite (annule les déplacements) | « Place droite » sur le panneau | « Place droite » sur le panneau |

La commande touchée par le doigt s'entoure de blanc. Pour les palonniers et ce qui est derrière les sièges, pointe-les du doigt de loin.

Sans manette, la fenêtre du navigateur doit rester au premier plan.

## Si ça coince
- **Casque non détecté** : vérifie que Pimax Play voit le casque, puis ferme et rouvre le navigateur.
- **« Ce navigateur ne gère pas la VR »** : ouvre la page dans Chrome ou Edge.
- **Pas de bouton 🥽 VR** : recharge la page avec Ctrl + F5.
- **Image saccadée** : baisse la « Netteté » avant d'entrer en VR, ou la résolution dans Pimax Play.
- **Toujours rien** : choisis SteamVR comme runtime OpenXR (SteamVR > Paramètres > OpenXR), puis relance le navigateur.

## Pour modifier Checklister
`vr.js` se charge après `index.html` et `cockpit3d.js`, et réutilise leurs fonctions et variables globales. Si l'une d'elles change de nom, adapte `vr.js`. Il passe par `Cockpit3D.vr`, défini à la fin de `cockpit3d.js` ; sans lui, le bouton VR n'apparaît pas et le reste marche normalement.
