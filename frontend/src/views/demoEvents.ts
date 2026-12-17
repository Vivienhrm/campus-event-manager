// Données de démonstration en attendant le contrat de la liste des événements.
type Sample = [number, string, string, string, string, number, string, string]
const samples: Sample[] = [
 [2,'Musique','Concert de rentrée','Bayonne · Maison de l’étudiant','19h00',42,'Association musicale','Trois groupes étudiants se partagent la scène pour une soirée de concerts.'],
 [4,'Sport','Tournoi de volley','Anglet · Gymnase du campus','14h30',12,'Bureau des sports','Un tournoi par équipes de quatre, ouvert à tous les niveaux.'],
 [7,'Atelier','Initiation à la photo','Pau · Bibliothèque universitaire','10h00',0,'Club photo','Apprends à composer une image en lumière naturelle. Apporte ton téléphone ou ton appareil photo.'],
 [9,'Culture','Cinéma en plein air','Anglet · Pelouse du campus','20h00',68,'Ciné-club','Projection en plein air suivie d’une discussion avec le ciné-club.'],
 [12,'Rencontre','Café des langues','Bayonne · Cafétéria','17h30',18,'Bureau international','Rencontre des étudiants internationaux autour de tables de conversation.'],
 [15,'Informatique','Atelier Vue.js','Anglet · Salle informatique','16h00',8,'Club informatique','Crée ton premier composant et découvre comment afficher une liste avec Vue.'],
 [-2,'Sport','Course du campus','Pau · Stade universitaire','09h00',0,'Bureau des sports','Une boucle de cinq kilomètres sur le campus.'],
 [-7,'Musique','Scène ouverte','Bayonne · Maison de l’étudiant','18h00',0,'Association musicale','Une soirée de découvertes musicales.']
]

export const events = samples.map(([days,category,title,place,time,seats,host,description],id)=>{
 const date = new Date()
 date.setDate(date.getDate()+days)
 return {category,title,place,time,seats,host,description,id,date}
})
