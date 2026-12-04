# Longrich Shop — plateforme de vente

Application React + Vite + Supabase. Interface mobile/ordinateur, catalogue, recherche, catégories, panier, commande WhatsApp et espace administrateur.

## 1. Installation locale
1. Installer Node.js 20 ou plus récent.
2. Ouvrir ce dossier dans un terminal.
3. Exécuter `npm install`.
4. Copier `.env.example` vers `.env.local`.
5. Renseigner l'URL Supabase et la clé `anon` publique.
6. Exécuter `npm run dev`.

## 2. Configuration Supabase
1. Créer un projet Supabase.
2. Ouvrir SQL Editor et exécuter intégralement `supabase/schema.sql`.
3. Dans Authentication > Users, créer le compte administrateur.
4. Copier l'UUID de cet utilisateur.
5. Exécuter dans SQL Editor : `insert into public.user_roles(user_id, role) values ('UUID_ICI', 'admin');`
6. Dans Storage, vérifier que le bucket `product-images` a été créé par le script.
7. Déployer l'application seulement après avoir testé le compte admin et une commande.

## 3. Commandes
- `npm run dev` : développement.
- `npm run build` : compilation de production.
- `npm run preview` : aperçu de production.

## 4. Déploiement Render (site statique)
- Build command : `npm install && npm run build`
- Publish directory : `dist`
- Ajouter les variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_WHATSAPP_NUMBER`.
- Après modification des variables, relancer un déploiement.

## Fonctionnement
- Les commandes sont enregistrées dans Supabase si la connexion est configurée, puis le récapitulatif est ouvert sur WhatsApp.
- WhatsApp ne confirme pas automatiquement une vente : le vendeur doit confirmer disponibilité, frais et délai de livraison.
- Les prix et photos de démonstration ne constituent pas un catalogue Longrich officiel. Remplacez-les par les références, visuels, compositions et prix réellement confirmés.
- Le site est une boutique indépendante et ne prétend pas être le site officiel Longrich.
- La clé `anon` est destinée au navigateur et protégée par les politiques RLS. Ne jamais mettre une clé `service_role` dans le frontend.
