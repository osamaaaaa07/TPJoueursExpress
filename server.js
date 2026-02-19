const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const app = express();
const PORT = 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tp_joueur_express';

const joueursFile = path.join(__dirname, 'data', 'joueurs.json');
const equipesFile = path.join(__dirname, 'data', 'equipes.json');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const equipeSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    nom: { type: String, required: true },
    pays: { type: String, required: true }
  },
  { versionKey: false }
);

const joueurSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    idEquipe: { type: Number, required: true },
    nom: { type: String, required: true },
    numero: { type: Number, required: true },
    poste: { type: String, required: true }
  },
  { versionKey: false }
);

const Equipe = mongoose.model('Equipe', equipeSchema);
const Joueur = mongoose.model('Joueur', joueurSchema);

async function seedIfEmpty() {
  const nbJoueurs = await Joueur.countDocuments();
  const nbEquipes = await Equipe.countDocuments();

  if (nbEquipes === 0) {
    const equipes = readJson(equipesFile);
    if (equipes.length) {
      await Equipe.insertMany(equipes);
    }
  }

  if (nbJoueurs === 0) {
    const joueurs = readJson(joueursFile);
    if (joueurs.length) {
      await Joueur.insertMany(joueurs);
    }
  }
}

app.use(express.json());

app.get('/', (req, res) => {
  res.send('hello world');
});

// CRUD joueur
app.get('/api/joueurs', async (req, res) => {
  const joueurs = await Joueur.find().sort({ id: 1 });
  res.json(joueurs);
});

app.get('/api/joueurs/:id', async (req, res) => {
  const id = Number(req.params.id);
  const joueur = await Joueur.findOne({ id });
  if (!joueur) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }
  return res.json(joueur);
});

app.post('/api/joueurs', async (req, res) => {
  const { idEquipe, nom, numero, poste } = req.body;
  if (!nom || !poste || !idEquipe || !numero) {
    return res.status(400).json({
      message: 'idEquipe, nom, numero et poste sont obligatoires'
    });
  }

  const last = await Joueur.findOne().sort({ id: -1 });
  const newId = last ? last.id + 1 : 1;
  const nouveauJoueur = {
    id: newId,
    idEquipe: Number(idEquipe),
    nom,
    numero: Number(numero),
    poste
  };

  await Joueur.create(nouveauJoueur);
  return res.status(201).json(nouveauJoueur);
});

app.put('/api/joueurs/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { idEquipe, nom, numero, poste } = req.body;
  if (!nom || !poste || !idEquipe || !numero) {
    return res.status(400).json({
      message: 'idEquipe, nom, numero et poste sont obligatoires'
    });
  }

  const joueur = await Joueur.findOneAndUpdate(
    { id },
    {
      idEquipe: Number(idEquipe),
      nom,
      numero: Number(numero),
      poste
    },
    { new: true }
  );

  if (!joueur) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }

  return res.json(joueur);
});

app.delete('/api/joueurs/:id', async (req, res) => {
  const id = Number(req.params.id);
  const supprime = await Joueur.findOneAndDelete({ id });
  if (!supprime) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }

  return res.json(supprime);
});

// Joueurs d'une equipe
app.get('/api/equipes/:idEquipe/joueurs', async (req, res) => {
  const idEquipe = Number(req.params.idEquipe);
  const filtered = await Joueur.find({ idEquipe }).sort({ id: 1 });
  return res.json(filtered);
});

// Equipe d'un joueur
app.get('/api/joueurs/:id/equipe', async (req, res) => {
  const id = Number(req.params.id);
  const joueur = await Joueur.findOne({ id });
  if (!joueur) {
    return res.status(404).json({ message: 'Joueur introuvable' });
  }

  const equipe = await Equipe.findOne({ id: joueur.idEquipe });
  if (!equipe) {
    return res.status(404).json({ message: 'Equipe introuvable pour ce joueur' });
  }

  return res.json(equipe);
});

// Recherche joueur par nom
app.get('/api/joueurs/recherche/nom/:nom', async (req, res) => {
  const nom = req.params.nom.toLowerCase();
  const resultats = await Joueur.find({ nom: { $regex: nom, $options: 'i' } }).sort({ id: 1 });
  return res.json(resultats);
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: 'Erreur serveur' });
});

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    await seedIfEmpty();
    app.listen(PORT, () => {
      console.log(`Serveur lance sur http://localhost:${PORT}`);
      console.log(`Mongo connecte: ${MONGODB_URI}`);
    });
  })
  .catch((error) => {
    console.error('Erreur connexion MongoDB:', error.message);
    process.exit(1);
  });
