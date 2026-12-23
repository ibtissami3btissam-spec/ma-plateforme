
import express from "express";
import dotenv from "dotenv";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

// ==================================================
// 1. CONFIGURATION GENERALE
// ==================================================

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicPath = path.join(__dirname, "public");

// Configuration Gemini
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const GEMINI_MODEL =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Vérification de la clé API
if (!GEMINI_API_KEY) {
    console.error(
        "ERREUR : GEMINI_API_KEY est absente du fichier .env"
    );
    process.exit(1);
}

// Initialisation de Gemini
const ai = new GoogleGenAI({
    apiKey: GEMINI_API_KEY
});

console.log("Gemini initialise avec succes.");
console.log("Modele utilise :", GEMINI_MODEL);


// ==================================================
// 2. CONFIGURATION DES FICHIERS
// ==================================================

const upload = multer({

    storage: multer.memoryStorage(),

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 2
    }

});

const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp"
];


// ==================================================
// 3. CONFIGURATION EXPRESS
// ==================================================

app.use(express.json());

app.use(express.urlencoded({
    extended: true
}));

// Vérifier le dossier public
if (!fs.existsSync(publicPath)) {

    console.error(
        "ERREUR : le dossier public est introuvable."
    );

}

// Servir les fichiers HTML, CSS et JavaScript
app.use(express.static(publicPath));


// ==================================================
// 4. PAGE D'ACCUEIL
// ==================================================

app.get("/", (req, res) => {

    const indexPath = path.join(
        publicPath,
        "index.html"
    );

    if (!fs.existsSync(indexPath)) {

        return res.status(404).send(
            "Erreur : index.html introuvable dans public."
        );

    }

    res.sendFile(indexPath);

});


// ==================================================
// 5. TEST DU SERVEUR
// ==================================================

app.get("/api/status", (req, res) => {

    res.json({

        success: true,

        message: "Serveur EduCorrect AI operationnel",

        geminiConfigured: Boolean(GEMINI_API_KEY),

        model: GEMINI_MODEL

    });

});


// ==================================================
// 6. FONCTION DE VERIFICATION DES FICHIERS
// ==================================================

function validateFile(file) {

    if (!file) {
        return "Fichier manquant.";
    }

    if (!allowedTypes.includes(file.mimetype)) {

        return (
            "Format non accepte. " +
            "Utilisez PDF, JPG, PNG ou WEBP."
        );

    }

    if (file.size > 10 * 1024 * 1024) {

        return "Le fichier depasse la limite de 10 Mo.";

    }

    return null;

}


// ==================================================
// 7. ROUTE PRINCIPALE : CORRECTION AVEC GEMINI
// ==================================================

app.post(
    "/api/correct",

    upload.fields([

        {
            name: "studentCopy",
            maxCount: 1
        },

        {
            name: "referenceFile",
            maxCount: 1
        }

    ]),

    async (req, res) => {

        try {

            // ------------------------------------------
            // A. RECUPERER LES FICHIERS
            // ------------------------------------------

            const studentFile =
                req.files?.studentCopy?.[0];

            const referenceFile =
                req.files?.referenceFile?.[0];

            // ------------------------------------------
            // B. VERIFIER LA COPIE DE L'ELEVE
            // ------------------------------------------

            if (!studentFile) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Veuillez importer la copie de l'eleve."

                });

            }

            const studentError =
                validateFile(studentFile);

            if (studentError) {

                return res.status(400).json({

                    success: false,

                    message: studentError

                });

            }

            // ------------------------------------------
            // C. VERIFIER LE CORRIGE FACULTATIF
            // ------------------------------------------

            if (referenceFile) {

                const referenceError =
                    validateFile(referenceFile);

                if (referenceError) {

                    return res.status(400).json({

                        success: false,

                        message:
                            "Corrige de reference : " +
                            referenceError

                    });

                }

            }

            // ------------------------------------------
            // D. RECUPERER LES DONNEES DU FORMULAIRE
            // ------------------------------------------

            const studentName =
                req.body.studentName || "Non precise";

            const subject =
                req.body.subject || "Non precisee";

            const grade =
                req.body.grade ||
                req.body.gradeLevel ||
                "Non precise";

            const maxPoints =
                Number(req.body.maxPoints || 10);

            const rubric =
                req.body.rubric || "";

            const instructions =
                req.body.instructions ||
                req.body.teacherInstructions ||
                "";

            const referenceText =
                req.body.referenceText || "";


            if (
                !Number.isFinite(maxPoints) ||
                maxPoints <= 0 ||
                maxPoints > 100
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "La note maximale doit etre comprise entre 1 et 100."

                });

            }


            // ------------------------------------------
            // E. PREPARER LES INSTRUCTIONS PEDAGOGIQUES
            // ------------------------------------------

            const prompt = `
Tu es EduCorrect AI, un assistant pedagogique
specialise dans la correction des copies scolaires.

Tu aides les enseignants a analyser les travaux
des eleves de maniere precise, objective et pedagogique.

INFORMATIONS GENERALES

Nom de l'eleve : ${studentName}
Matiere : ${subject}
Niveau scolaire : ${grade}
Note maximale : ${maxPoints} points

BAREME DE L'ENSEIGNANT

${rubric || "Aucun bareme detaille fourni."}

CONSIGNES DE L'ENSEIGNANT

${instructions || "Aucune consigne supplementaire."}

CORRIGE ECRIT DE REFERENCE

${referenceText || "Aucun corrige ecrit fourni."}

FICHIER DE REFERENCE

${referenceFile
    ? "Un fichier de reference est joint. Utilise-le pour comparer les reponses."
    : "Aucun fichier de reference n'a ete fourni."}

MISSION

Analyse le document de l'eleve joint.

Pour chaque question ou exercice :

1. Identifie clairement la question.
2. Retranscris la reponse de l'eleve si elle est lisible.
3. Indique si la reponse est correcte, partiellement correcte ou incorrecte.
4. Explique les erreurs de l'eleve.
5. Donne la reponse correcte.
6. Explique la methode de resolution.
7. Attribue une note indicative selon le bareme.

REGLES IMPORTANTES

- Ne jamais inventer une reponse illisible.
- Signaler les parties impossibles a lire.
- Accepter toute methode de resolution mathematiquement
  ou scientifiquement correcte.
- Respecter le bareme fourni par l'enseignant.
- Ne pas penaliser deux fois la meme erreur.
- Ne pas inventer de questions absentes du document.
- Si le corrige de reference est fourni, l'utiliser
  comme reference sans ignorer les autres methodes correctes.
- La somme des points ne doit jamais depasser
  ${maxPoints} points.

FORMAT DE LA REPONSE

1. INFORMATIONS SUR LA COPIE

2. CORRECTION DETAILLEE DE CHAQUE QUESTION

3. ERREURS IDENTIFIEES

4. REPONSES CORRECTES ET EXPLICATIONS

5. BAREME ET NOTES PAR QUESTION

6. NOTE TOTALE PROPOSEE : X / ${maxPoints}

7. POINTS FORTS DE L'ELEVE

8. DIFFICULTES RENCONTREES

9. CONSEILS PEDAGOGIQUES POUR PROGRESSER

La correction est une proposition pedagogique.
L'enseignant doit verifier et valider la note finale.
`;


            // ------------------------------------------
            // F. PREPARER LE CONTENU POUR GEMINI
            // ------------------------------------------

            const parts = [

                {
                    text: prompt
                },

                {
                    inlineData: {

                        mimeType: studentFile.mimetype,

                        data: studentFile.buffer.toString("base64")

                    }
                }

            ];

            // Ajouter le corrigé de référence s'il existe
            if (referenceFile) {

                parts.push({

                    inlineData: {

                        mimeType: referenceFile.mimetype,

                        data:
                            referenceFile.buffer.toString("base64")

                    }

                });

            }


            // ------------------------------------------
            // G. ENVOYER LES DOCUMENTS A GEMINI
            // ------------------------------------------

            console.log("--------------------------------");

            console.log("Nouvelle demande de correction");

            console.log("Eleve :", studentName);

            console.log("Matiere :", subject);

            console.log("Modele :", GEMINI_MODEL);

            console.log("Copie :", studentFile.originalname);

            console.log(
                "Corrige fourni :",
                Boolean(referenceFile)
            );

            console.log("Envoi a Gemini...");


            const response = await ai.models.generateContent({

                model: GEMINI_MODEL,

                contents: [

                    {
                        role: "user",

                        parts: parts
                    }

                ]

            });


            // ------------------------------------------
            // H. RECUPERER LA REPONSE DE GEMINI
            // ------------------------------------------

            const analysis = response.text;

            if (!analysis || !analysis.trim()) {

                throw new Error(
                    "Gemini n'a retourne aucun contenu."
                );

            }


            // ------------------------------------------
            // I. RETOURNER LE RESULTAT AU NAVIGATEUR
            // ------------------------------------------

            console.log(
                "Correction generee avec succes."
            );

            res.json({

                success: true,

                message:
                    "Correction effectuee avec succes.",

                studentName: studentName,

                subject: subject,

                grade: grade,

                maxPoints: maxPoints,

                analysis: analysis

            });

        }

        catch (error) {

            console.error(
                "ERREUR GEMINI :",
                error
            );

            let message =
                error.message ||
                "Erreur inconnue pendant la correction.";

            const statusCode =
                error.status || error.statusCode || 500;

            if (statusCode === 404) {

                message =
                    "Modele Gemini introuvable ou indisponible. " +
                    "Verifiez GEMINI_MODEL dans votre fichier .env.";

            }

            else if (statusCode === 400) {

                message =
                    "Requete invalide. Verifiez le format des documents et les donnees envoyees.";

            }

            else if (
                statusCode === 401 ||
                statusCode === 403
            ) {

                message =
                    "Probleme d'authentification ou d'autorisation. Verifiez votre cle API Gemini et les acces du service.";

            }

            else if (statusCode === 429) {

                message =
                    "Limite d'utilisation de Gemini atteinte. Reessayez ulterieurement.";

            }

            res.status(statusCode >= 400 && statusCode < 600
                ? statusCode
                : 500
            ).json({

                success: false,

                message: message

            });

        }

    }

);


// ==================================================
// 8. GESTION GENERALE DES ERREURS
// ==================================================

app.use((error, req, res, next) => {

    console.error(
        "ERREUR SERVEUR :",
        error
    );

    if (error instanceof multer.MulterError) {

        if (error.code === "LIMIT_FILE_SIZE") {

            return res.status(400).json({

                success: false,

                message:
                    "Le fichier depasse la limite de 10 Mo."

            });

        }

        return res.status(400).json({

            success: false,

            message:
                "Erreur pendant le telechargement du fichier."

        });

    }

    res.status(500).json({

        success: false,

        message:
            "Une erreur interne est survenue sur le serveur."

    });

});


// ==================================================
// 9. DEMARRAGE DU SERVEUR
// ==================================================

app.listen(PORT, () => {

    console.log("");

    console.log("================================");

    console.log("       EDUCORRECT AI");

    console.log("================================");

    console.log(
        `Serveur : http://localhost:${PORT}`
    );

    console.log(
        `Modele Gemini : ${GEMINI_MODEL}`
    );

    console.log(
        `Dossier public : ${publicPath}`
    );

    console.log(
        "API Gemini : configuree"
    );

    console.log("================================");

    console.log("");

});
