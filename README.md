# 🚢 Application Web de Gestion des Escales Maritimes – Marsa Maroc

### 🧭 Présentation générale
Ce projet consiste en une **application web de gestion des escales maritimes**, développée dans le cadre de mon **stage d’été au sein de Marsa Maroc** (du 01 juillet au 31 août 2025).  
L’objectif principal est de **digitaliser et d’optimiser la gestion des opérations portuaires**, notamment la gestion des navires, des terminaux, des ports, des cargaisons et des visites maritimes.

---

## 🏢 Contexte du projet

- **Entreprise d’accueil :** Marsa Maroc – Opérateur portuaire national  
- **Stagiaire :** *Zineb Taghti*  
- **Encadrant :** *M. Mahjoubi Abdenasser*  
- **Établissement :** ENSA El Jadida – Département Télécommunications, Réseaux et Informatique  
- **Filière :** Ingénierie Informatique et Technologies Émergentes (2ITE)  
- **Période de stage :** du 01 juillet au 31 août 2025  

Ce projet s’inscrit dans la démarche de **transformation numérique** de Marsa Maroc et vise à **améliorer la coordination, la traçabilité et la productivité** des opérations portuaires à travers une plateforme moderne et intuitive.

---

## ⚙️ Technologies utilisées

### 🔧 Backend (architecture microservices)
- **Java 17**  
- **Spring Boot**  
- **Spring Cloud (Eureka Server, API Gateway)**  
- **Spring Security & Keycloak** (authentification et gestion des rôles)  
- **MySQL** (stockage et persistance des données)  
- **Maven** (gestion des dépendances)

### 💻 Frontend
- **Angular 17** (TypeScript, HTML, SCSS)  
- **Intégration avec API REST**  
- **API OpenWeatherMap** (affichage des conditions météorologiques portuaires)

### 🛠️ Outils et environnements
- **IntelliJ IDEA** → Développement du backend  
- **Visual Studio Code** → Développement du frontend  
- **StarUML** → Modélisation UML  
- **Postman** → Tests d’API  
- **Git & GitHub** → Gestion de version et collaboration

---

## 🧩 Architecture du système

Le système repose sur une <strong>architecture microservices</strong> combinée à une organisation <strong>MVC (Model-View-Controller)</strong> afin de garantir la modularité, la maintenabilité et l’évolutivité du projet.<br>

<div align="center">
  <img src="https://github.com/user-attachments/assets/317e7cd5-225a-41b5-bc66-f0f9d093df24" alt="archi_systeme" width="600">
</div>



## 🚀 Fonctionnalités principales

### 🔐 Authentification et gestion des utilisateurs
- Connexion sécurisée via **Keycloak**  
- Gestion des rôles : *Administrateur* / *Opérateur*  
- Attribution des terminaux et ports aux utilisateurs  

### 🚢 Gestion des navires
- Ajout, modification, suppression et consultation des navires  
- Association des navires aux visites maritimes  

### ⚓ Gestion des ports et terminaux
- Gestion complète des ports et terminaux  
- Filtrage et recherche des infrastructures disponibles  

### 📦 Gestion des types de marchandises
- Ajout, édition et suppression des types de cargaisons (conteneurs, RoRo, divers)  

### 🗓️ Gestion des visites maritimes
- Création d’**Avis d’Arrivée (AD)** et de **Déclarations Préalables d’Arrivée (DAP)**  
- Suivi des **déclarations de marchandises** et **connaissements**  
- Filtrage par statut (prévue, validée, clôturée, annulée)  
- Tableau de bord avec statistiques en temps réel  

---

## 🧪 Tests réalisés
- **Tests unitaires :** vérification des fonctionnalités individuelles (CRUD, validation des données)  
- **Tests d’intégration :** vérification des échanges entre microservices et base de données  
- **Tests End-to-End :** simulation complète de scénarios réels d’utilisation  

---

## 🚧 Installation et exécution

### 📁 Prérequis
- **Java 17+**
- **Node.js 18+**
- **MySQL 8+**
- **Keycloak** installé et configuré
- **Maven** et **Angular CLI**

### 🧰 Étapes d’installation

1. **Cloner le projet :**
   ```bash
   git clone https://github.com/zinebtaghti/marsa-maroc-gestion-escales.git
   cd marsa-maroc-escale
   
2. **Configurer la base de données:**

Chaque microservice possède sa propre base de données MySQL.  
Avant de lancer les microservices, vous devez créer les bases et mettre à jour leurs fichiers `application.properties`.

3. **Lancer les microservices :**

Pour chaque microservice, exécuter la commande suivante depuis son dossier racine :
mvn spring-boot:run

Chaque microservice utilise sa propre base de données MySQL.
Assurez-vous que les bases sont créées et que les informations de connexion sont correctes dans application.properties.

4. **Lancer le frontend :**
cd frontend
npm install
ng serve

6. **Accéder à l’application :**
- Frontend : [http://localhost:4200](http://localhost:4200)
- API Gateway : [http://localhost:8888](http://localhost:8888)
- Eureka : [http://localhost:8761](http://localhost:8761)
- Keycloak : [http://localhost:8080](http://localhost:8080)
  
### 📊 Tableau de bord et statistiques
L’interface propose :
- Des graphiques sur les navires, terminaux et cargaisons
- Des indicateurs en temps réel sur le nombre de visites ac-tives
- Un aperçu de la météo portuaire via OpenWeatherMap
### 🎬 Démonstration vidéo
Vous pouvez visualiser une courte démonstration de l’application ci-dessous :

https://github.com/user-attachments/assets/775d3a9c-ffa8-43fa-825b-c8fbefef7e32


### 🧠 Méthodologie
Le projet a été conduit selon la méthodologie Agile Scrum, avec une organisation en 7 sprints :
1. Authentification et utilisateurs
2. Navires
3. Ports
4. Types de marchandises
5. Terminaux
6. Visites maritimes
7. Rapport et finalisation
### 👩‍💻 Auteure
Zineb Taghti
Étudiante en 3ᵉ année cycle ingénieur – ENSA El Jadida
Spécialité : Ingénierie Informatique et Technologies Émergentes (2ITE)
📧 zineb.taghti3@gmail.com

Stage réalisé à Marsa Maroc, encadré par M. Mahjoubi Abdenasser
### 🏁 Conclusion

Cette application représente une solution innovante et durable pour la gestion des escales maritimes au sein de Marsa Maroc.
Elle permet de centraliser les informations, renforcer la coordination entre les acteurs portuaires et améliorer la productivité des opérations portuaires.

Le projet ouvre également des perspectives d’amélioration, notamment sur les rapports analytiques et le suivi en temps réel des escales.
