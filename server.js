const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

const joueursFile = path.join(__dirname, 'data', 'joueurs.json');
const equipesFile = path.join(__dirname, 'data', 'equipes.json');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJoueurs(joueurs) {
  fs.writeFileSync(joueursFile, JSON.stringify(joueurs, null, 2), 'utf8');
}

app.use(express.json());

app.get('/', (req, res) => {
  res.send('hello world');
});

// CRUD joueur
app.get('/api/joueurs', (req, res) => {
  const joueurs = readJson(joueursFile);
  res.json(joueurs);
});

app.get('/api/joueurs/:id', (req, res) => {
  const joueurs = readJson(joueursFile);
  const id = Number(req.params.id);
  const joueur = joueurs.find((j) => j.id === id);
  if (!joueur) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }
  return res.json(joueur);
});

app.post('/api/joueurs', (req, res) => {
  const joueurs = readJson(joueursFile);
  const { idEquipe, nom, numero, poste } = req.body;
  if (!nom || !poste || !idEquipe || !numero) {
    return res.status(400).json({
      message: 'idEquipe, nom, numero et poste sont obligatoires'
    });
  }

  const newId = joueurs.length ? joueurs[joueurs.length - 1].id + 1 : 1;
  const nouveauJoueur = {
    id: newId,
    idEquipe: Number(idEquipe),
    nom,
    numero: Number(numero),
    poste
  };

  joueurs.push(nouveauJoueur);
  writeJoueurs(joueurs);
  return res.status(201).json(nouveauJoueur);
});

app.put('/api/joueurs/:id', (req, res) => {
  const joueurs = readJson(joueursFile);
  const id = Number(req.params.id);
  const joueur = joueurs.find((j) => j.id === id);
  if (!joueur) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }

  const { idEquipe, nom, numero, poste } = req.body;
  if (!nom || !poste || !idEquipe || !numero) {
    return res.status(400).json({
      message: 'idEquipe, nom, numero et poste sont obligatoires'
    });
  }

  joueur.idEquipe = Number(idEquipe);
  joueur.nom = nom;
  joueur.numero = Number(numero);
  joueur.poste = poste;

  writeJoueurs(joueurs);
  return res.json(joueur);
});

app.delete('/api/joueurs/:id', (req, res) => {
  const joueurs = readJson(joueursFile);
  const id = Number(req.params.id);
  const index = joueurs.findIndex((j) => j.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }

  const [supprime] = joueurs.splice(index, 1);
  writeJoueurs(joueurs);
  return res.json(supprime);
});

// Joueurs d'une equipe
app.get('/api/equipes/:idEquipe/joueurs', (req, res) => {
  const joueurs = readJson(joueursFile);
  const idEquipe = Number(req.params.idEquipe);
  const filtered = joueurs.filter((j) => j.idEquipe === idEquipe);
  return res.json(filtered);
});

// Equipe d'un joueur
app.get('/api/joueurs/:id/equipe', (req, res) => {
  const joueurs = readJson(joueursFile);
  const equipes = readJson(equipesFile);
  const id = Number(req.params.id);
  const joueur = joueurs.find((j) => j.id === id);
  if (!joueur) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }

  const equipe = equipes.find((e) => e.id === joueur.idEquipe);
  if (!equipe) {
    return res.status(404).json({ message: 'Equipe introuvable pour ce joueur' });
  }

  return res.json(equipe);
});

// Recherche joueur par nom
app.get('/api/joueurs/recherche/nom/:nom', (req, res) => {
  const joueurs = readJson(joueursFile);
  const nom = req.params.nom.toLowerCase();
  const resultats = joueurs.filter((j) => String(j.nom).toLowerCase().includes(nom));
  return res.json(resultats);
});

app.listen(PORT, () => {
  console.log(`Serveur lance sur http://localhost:${PORT}`);
});
