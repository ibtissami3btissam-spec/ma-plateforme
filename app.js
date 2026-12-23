
/* =====================================================
   EDUCORRECT AI
   Gestion complete de la plateforme pedagogique
   Connexion reelle avec Gemini
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

    // =================================================
    // 1. INITIALISATION
    // =================================================

    let profiles = JSON.parse(
        localStorage.getItem("eduProfiles") || "[]"
    );

    let results = JSON.parse(
        localStorage.getItem("eduResults") || "[]"
    );

    let currentTeacher =
        localStorage.getItem("eduTeacher") || "";

    // Recuperation des elements principaux
    const loginForm = document.getElementById("loginForm");
    const loginView = document.getElementById("loginView");
    const appView = document.getElementById("appView");

    const correctionForm =
        document.getElementById("correctionForm");

    const correctionStatus =
        document.getElementById("correctionStatus");

    const analysisResult =
        document.getElementById("analysisResult");

    const analyzeBtn =
        document.getElementById("analyzeBtn");


    // =================================================
    // 2. SAUVEGARDE DES DONNEES
    // =================================================

    function saveProfiles() {

        localStorage.setItem(
            "eduProfiles",
            JSON.stringify(profiles)
        );

    }

    function saveResults() {

        localStorage.setItem(
            "eduResults",
            JSON.stringify(results)
        );

    }


    // =================================================
    // 3. CONNEXION DE L'ENSEIGNANT
    // =================================================

    if (loginForm) {

        loginForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const teacherName =
                document.getElementById("teacherName").value.trim();

            const massarCode =
                document.getElementById("massarCode").value.trim();

            const loginError =
                document.getElementById("loginError");

            if (!teacherName || !massarCode) {

                loginError.textContent =
                    "Veuillez remplir tous les champs.";

                loginError.classList.remove("hidden");

                return;

            }

            currentTeacher = teacherName;

            localStorage.setItem(
                "eduTeacher",
                teacherName
            );

            loginError.classList.add("hidden");

            showApplication();

        });

    }


    function showApplication() {

        if (loginView) {
            loginView.classList.add("hidden");
        }

        if (appView) {
            appView.classList.remove("hidden");
        }

        const teacherLabel =
            document.getElementById("teacherLabel");

        if (teacherLabel) {
            teacherLabel.textContent = currentTeacher;
        }

        updateDashboard();

        displayProfiles();

        displayResults();

    }


    // =================================================
    // 4. DECONNEXION
    // =================================================

    const logoutBtn =
        document.getElementById("logoutBtn");

    if (logoutBtn) {

        logoutBtn.addEventListener("click", function () {

            localStorage.removeItem("eduTeacher");

            currentTeacher = "";

            if (appView) {
                appView.classList.add("hidden");
            }

            if (loginView) {
                loginView.classList.remove("hidden");
            }

            if (loginForm) {
                loginForm.reset();
            }

        });

    }


    // =================================================
    // 5. NAVIGATION ENTRE LES ONGLETS
    // =================================================

    const tabs = document.querySelectorAll(".tab");

    const panels = document.querySelectorAll(".tab-panel");


    function openTab(tabName) {

        tabs.forEach(tab => {

            tab.classList.remove("active");

            if (tab.dataset.tab === tabName) {
                tab.classList.add("active");
            }

        });

        panels.forEach(panel => {
            panel.classList.add("hidden");
        });

        const selectedPanel =
            document.getElementById(tabName + "Tab");

        if (selectedPanel) {
            selectedPanel.classList.remove("hidden");
        }

    }


    tabs.forEach(tab => {

        tab.addEventListener("click", function () {

            openTab(this.dataset.tab);

        });

    });


    document.querySelectorAll("[data-open]").forEach(button => {

        button.addEventListener("click", function () {

            openTab(this.dataset.open);

        });

    });


    // =================================================
    // 6. CREATION DES PROFILS ELEVES
    // =================================================

    const profileForm =
        document.getElementById("profileForm");

    if (profileForm) {

        profileForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const formData = new FormData(profileForm);

            const profile = {

                id: Date.now(),

                name: formData.get("name"),

                level: formData.get("level"),

                observations: formData.getAll("observations"),

                notes: formData.get("notes"),

                frequency: formData.get("frequency"),

                date: new Date().toLocaleDateString("fr-FR")

            };

            profiles.push(profile);

            saveProfiles();

            profileForm.reset();

            displayProfiles();

            updateDashboard();

            alert(
                "Le profil de l'eleve a ete cree avec succes."
            );

        });

    }


    // =================================================
    // 7. AFFICHAGE DES PROFILS
    // =================================================

    function displayProfiles() {

        const profilesList =
            document.getElementById("profilesList");

        if (!profilesList) return;

        profilesList.innerHTML = "";

        if (profiles.length === 0) {

            profilesList.innerHTML =
                '<p class="subtle">Aucun profil eleve enregistre.</p>';

            return;

        }

        profiles.forEach(profile => {

            const card = document.createElement("article");

            card.className = "card";

            const title = document.createElement("h3");

            title.textContent = profile.name;

            const level = document.createElement("p");

            level.textContent =
                "Classe : " + profile.level;

            const frequency = document.createElement("p");

            frequency.textContent =
                "Frequence : " + profile.frequency;

            const observationsTitle =
                document.createElement("b");

            observationsTitle.textContent = "Observations :";

            const observations = document.createElement("p");

            observations.textContent =
                profile.observations?.length
                    ? profile.observations.join(", ")
                    : "Aucune observation selectionnee.";

            const notes = document.createElement("p");

            notes.textContent =
                "Notes : " + (profile.notes || "Aucune");

            const date = document.createElement("small");

            date.textContent =
                "Date : " + profile.date;

            const deleteButton =
                document.createElement("button");

            deleteButton.className = "btn secondary";

            deleteButton.textContent = "Supprimer";

            deleteButton.addEventListener("click", function () {

                deleteProfile(profile.id);

            });

            card.append(
                title,
                level,
                frequency,
                observationsTitle,
                observations,
                notes,
                date,
                deleteButton
            );

            profilesList.appendChild(card);

        });

    }


    // =================================================
    // 8. SUPPRESSION D'UN PROFIL
    // =================================================

    function deleteProfile(id) {

        if (!confirm("Voulez-vous supprimer ce profil ?")) {
            return;
        }

        profiles = profiles.filter(
            profile => profile.id !== id
        );

        saveProfiles();

        displayProfiles();

        updateDashboard();

    }


    // =================================================
    // 9. CORRECTION REELLE DES COPIES AVEC GEMINI
    // =================================================

    if (correctionForm) {

        correctionForm.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                const formData =
                    new FormData(correctionForm);

                // Recuperation des informations
                const studentName =
                    formData.get("studentName");

                const gradeLevel =
                    formData.get("gradeLevel");

                const subject =
                    formData.get("subject");

                const maxPoints =
                    Number(formData.get("maxPoints"));

                const studentCopy =
                    formData.get("studentCopy");

                const referenceFile =
                    formData.get("referenceFile");

                const referenceText =
                    formData.get("referenceText");

                const rubric =
                    formData.get("rubric");

                const teacherInstructions =
                    formData.get("teacherInstructions");


                // -------------------------------------
                // VERIFICATION DES DONNEES
                // -------------------------------------

                if (
                    !studentName ||
                    !studentName.trim() ||
                    !studentCopy ||
                    studentCopy.size === 0 ||
                    !maxPoints
                ) {

                    correctionStatus.textContent =
                        "Veuillez remplir les informations obligatoires.";

                    return;

                }

                if (
                    !Number.isFinite(maxPoints) ||
                    maxPoints < 1 ||
                    maxPoints > 10
                ) {

                    correctionStatus.textContent =
                        "Le bareme doit etre compris entre 1 et 10.";

                    return;

                }

                const allowedTypes = [
                    "application/pdf",
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                ];

                if (!allowedTypes.includes(studentCopy.type)) {

                    correctionStatus.textContent =
                        "Format de copie non autorise.";

                    return;

                }

                const maxSize =
                    10 * 1024 * 1024;

                if (studentCopy.size > maxSize) {

                    correctionStatus.textContent =
                        "La copie ne doit pas depasser 10 Mo.";

                    return;

                }

                if (
                    referenceFile &&
                    referenceFile.size > 0
                ) {

                    if (referenceFile.size > maxSize) {

                        correctionStatus.textContent =
                            "Le corrige ne doit pas depasser 10 Mo.";

                        return;

                    }

                    if (!allowedTypes.includes(referenceFile.type)) {

                        correctionStatus.textContent =
                            "Format du corrige non autorise.";

                        return;

                    }

                }


                // -------------------------------------
                // PREPARATION DES DONNEES
                // -------------------------------------

                const dataToSend = new FormData();

                dataToSend.append(
                    "studentCopy",
                    studentCopy
                );

                if (
                    referenceFile &&
                    referenceFile.size > 0
                ) {

                    dataToSend.append(
                        "referenceFile",
                        referenceFile
                    );

                }

                dataToSend.append(
                    "studentName",
                    studentName
                );

                dataToSend.append(
                    "grade",
                    gradeLevel || "Non precise"
                );

                dataToSend.append(
                    "subject",
                    subject || "Non precisee"
                );

                dataToSend.append(
                    "maxPoints",
                    String(maxPoints)
                );

                dataToSend.append(
                    "referenceText",
                    referenceText || ""
                );

                dataToSend.append(
                    "rubric",
                    rubric || ""
                );

                dataToSend.append(
                    "instructions",
                    teacherInstructions || ""
                );


                // -------------------------------------
                // AFFICHER LE CHARGEMENT
                // -------------------------------------

                if (analyzeBtn) {

                    analyzeBtn.disabled = true;

                    analyzeBtn.dataset.originalText =
                        analyzeBtn.textContent;

                    analyzeBtn.textContent =
                        "Analyse en cours...";

                }

                correctionStatus.textContent =
                    "Envoi de la copie a Gemini. Veuillez patienter...";

                analysisResult.classList.add("hidden");


                try {

                    // ---------------------------------
                    // APPEL REEL AU SERVEUR
                    // ---------------------------------

                    console.log(
                        "Envoi de la copie a /api/correct..."
                    );

                    const response = await fetch(
                        "/api/correct",
                        {
                            method: "POST",
                            body: dataToSend
                        }
                    );


                    // ---------------------------------
                    // LECTURE DE LA REPONSE
                    // ---------------------------------

                    const data = await response.json();

                    console.log(
                        "Reponse du serveur :",
                        data
                    );


                    if (!response.ok || !data.success) {

                        throw new Error(
                            data.message ||
                            "Erreur pendant la correction."
                        );

                    }

                    if (
                        !data.analysis ||
                        !data.analysis.trim()
                    ) {

                        throw new Error(
                            "Gemini n'a retourne aucune analyse."
                        );

                    }


                    // ---------------------------------
                    // EXTRACTION INDICATIVE DE LA NOTE
                    // ---------------------------------

                    let proposedScore = null;

                    const scorePattern =
                        /(?:note\s+(?:totale|obtenue|propos[eé]e)|score)\s*(?:est|:|=)?\s*(\d+(?:[.,]\d+)?)\s*(?:\/|sur)\s*(\d+(?:[.,]\d+)?)/i;

                    const scoreMatch =
                        data.analysis.match(scorePattern);

                    if (scoreMatch) {

                        const extractedScore =
                            Number(scoreMatch[1].replace(",", "."));

                        const extractedMax =
                            Number(scoreMatch[2].replace(",", "."));

                        if (
                            Number.isFinite(extractedScore) &&
                            extractedMax === maxPoints &&
                            extractedScore >= 0 &&
                            extractedScore <= maxPoints
                        ) {

                            proposedScore = extractedScore;

                        }

                    }


                    // ---------------------------------
                    // ENREGISTREMENT DU RESULTAT
                    // ---------------------------------

                    const result = {

                        id: Date.now(),

                        studentName: studentName,

                        gradeLevel: gradeLevel,

                        subject: subject,

                        maxPoints: maxPoints,

                        proposedScore: proposedScore,

                        finalScore: null,

                        feedback:
                            "Correction generee par Gemini.",

                        analysis: data.analysis,

                        referenceText: referenceText,

                        rubric: rubric,

                        teacherInstructions:
                            teacherInstructions,

                        status: "pending",

                        date:
                            new Date().toLocaleDateString("fr-FR")

                    };

                    results.push(result);

                    saveResults();


                    // ---------------------------------
                    // AFFICHAGE DU RESULTAT
                    // ---------------------------------

                    showAnalysis(result);

                    updateDashboard();

                    displayResults();

                    correctionStatus.textContent =
                        "Correction terminee avec succes !";

                    console.log(
                        "Analyse Gemini terminee."
                    );

                    // Ne pas effacer le formulaire avant
                    // que l'analyse soit correctement recue.
                    correctionForm.reset();

                }

                catch (error) {

                    console.error(
                        "Erreur pendant la correction :",
                        error
                    );

                    correctionStatus.textContent =
                        "Erreur : " + error.message;

                    analysisResult.classList.remove("hidden");

                    analysisResult.textContent =
                        "La correction n'a pas pu etre effectuee : " +
                        error.message;

                }

                finally {

                    if (analyzeBtn) {

                        analyzeBtn.disabled = false;

                        analyzeBtn.textContent =
                            analyzeBtn.dataset.originalText ||
                            "Analyser avec Gemini";

                    }

                }

            }
        );

    }


    // =================================================
    // 10. AFFICHAGE DU RESULTAT DE GEMINI
    // =================================================

    function showAnalysis(result) {

        analysisResult.classList.remove("hidden");

        analysisResult.innerHTML = "";

        const card = document.createElement("div");

        card.className = "card";


        const title = document.createElement("h2");

        title.textContent =
            "Resultat de la correction";


        const student = document.createElement("p");

        student.textContent =
            "Eleve : " + result.studentName;


        const subject = document.createElement("p");

        subject.textContent =
            "Matiere : " + result.subject;


        const grade = document.createElement("p");

        grade.textContent =
            "Niveau : " + result.gradeLevel;


        const date = document.createElement("p");

        date.textContent =
            "Date : " + result.date;


        const correctionTitle =
            document.createElement("h3");

        correctionTitle.textContent =
            "Analyse pedagogique de Gemini";


        const correctionContent =
            document.createElement("div");

        correctionContent.textContent =
            result.analysis || result.feedback;

        correctionContent.style.whiteSpace = "pre-wrap";

        correctionContent.style.lineHeight = "1.8";

        correctionContent.style.padding = "15px";

        correctionContent.style.backgroundColor =
            "#f8fafc";

        correctionContent.style.borderRadius =
            "10px";

        correctionContent.style.overflowWrap =
            "anywhere";


        const score = document.createElement("p");

        if (result.proposedScore !== null &&
            result.proposedScore !== undefined) {

            score.textContent =
                "Note proposee : " +
                result.proposedScore +
                " / " +
                result.maxPoints;

        } else {

            score.textContent =
                "Note proposee : a verifier dans l'analyse de Gemini.";

        }


        const warning = document.createElement("p");

        warning.className = "notice warning";

        warning.textContent =
            "La correction et la note doivent etre verifiees par l'enseignant avant validation.";


        // Bouton de validation
        const approveButton =
            document.createElement("button");

        approveButton.className = "btn";

        approveButton.textContent =
            "Valider la note";

        approveButton.disabled =
            result.proposedScore === null ||
            result.proposedScore === undefined;

        approveButton.addEventListener("click", function () {

            approveResult(result.id);

        });


        // Bouton d'impression
        const printButton =
            document.createElement("button");

        printButton.className = "btn secondary";

        printButton.textContent =
            "Imprimer la correction";

        printButton.addEventListener("click", function () {

            printAnalysis(result);

        });


        card.append(
            title,
            student,
            subject,
            grade,
            date,
            score,
            correctionTitle,
            correctionContent,
            warning,
            approveButton,
            printButton
        );

        analysisResult.appendChild(card);

        analysisResult.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    }


    // =================================================
    // 11. IMPRESSION DE LA CORRECTION
    // =================================================

    function printAnalysis(result) {

        const printWindow =
            window.open("", "_blank");

        if (!printWindow) {

            alert(
                "Veuillez autoriser les fenetres popup."
            );

            return;

        }

        const container =
            printWindow.document.createElement("div");

        const title =
            printWindow.document.createElement("h2");

        title.textContent =
            "EduCorrect AI - Correction";

        const student =
            printWindow.document.createElement("p");

        student.textContent =
            "Eleve : " + result.studentName;

        const subject =
            printWindow.document.createElement("p");

        subject.textContent =
            "Matiere : " + result.subject;

        const analysis =
            printWindow.document.createElement("pre");

        analysis.textContent =
            result.analysis || result.feedback;

        analysis.style.whiteSpace = "pre-wrap";

        analysis.style.fontFamily = "Arial";

        analysis.style.lineHeight = "1.6";

        container.append(
            title,
            student,
            subject,
            analysis
        );

        printWindow.document.body.appendChild(container);

        printWindow.document.close();

        printWindow.focus();

        printWindow.print();

    }


    // =================================================
    // 12. AFFICHAGE DES RESULTATS ENREGISTRES
    // =================================================

    function displayResults() {

        const pendingResults =
            document.getElementById("pendingResults");

        const approvedResults =
            document.getElementById("approvedResults");

        if (!pendingResults || !approvedResults) {
            return;
        }

        pendingResults.innerHTML = "";

        approvedResults.innerHTML = "";

        const pending = results.filter(
            result => result.status === "pending"
        );

        const approved = results.filter(
            result => result.status === "approved"
        );


        // Copies en attente
        if (pending.length === 0) {

            pendingResults.innerHTML =
                '<p class="subtle">Aucune correction en attente.</p>';

        }

        pending.forEach(result => {

            const card =
                document.createElement("article");

            card.className = "card";


            const title =
                document.createElement("h3");

            title.textContent =
                result.studentName;


            const subject =
                document.createElement("p");

            subject.textContent =
                "Matiere : " + result.subject;


            const status =
                document.createElement("p");

            status.textContent =
                "Statut : En attente de validation.";


            const viewButton =
                document.createElement("button");

            viewButton.className = "btn";

            viewButton.textContent =
                "Voir la correction";

            viewButton.addEventListener("click", function () {

                showAnalysis(result);

            });


            const deleteButton =
                document.createElement("button");

            deleteButton.className = "btn secondary";

            deleteButton.textContent =
                "Supprimer";

            deleteButton.addEventListener("click", function () {

                deleteResult(result.id);

            });


            card.append(
                title,
                subject,
                status,
                viewButton,
                deleteButton
            );

            pendingResults.appendChild(card);

        });


        // Notes validees
        if (approved.length === 0) {

            approvedResults.innerHTML = `
                <tr>
                    <td colspan="4">
                        Aucune note validee.
                    </td>
                </tr>
            `;

        } else {

            approved.forEach(result => {

                const row =
                    document.createElement("tr");

                const name =
                    document.createElement("td");

                name.textContent =
                    result.studentName;


                const subject =
                    document.createElement("td");

                subject.textContent =
                    result.subject;


                const score =
                    document.createElement("td");

                score.textContent =
                    result.finalScore +
                    " / " +
                    result.maxPoints;


                const status =
                    document.createElement("td");

                status.textContent =
                    "Validee";


                row.append(
                    name,
                    subject,
                    score,
                    status
                );

                approvedResults.appendChild(row);

            });

        }

    }


    // =================================================
    // 13. SUPPRESSION D'UN RESULTAT
    // =================================================

    function deleteResult(id) {

        if (!confirm("Supprimer cette correction ?")) {
            return;
        }

        results = results.filter(
            result => result.id !== id
        );

        saveResults();

        displayResults();

        updateDashboard();

        if (analysisResult) {
            analysisResult.classList.add("hidden");
        }

    }


    // =================================================
    // 14. VALIDATION MANUELLE D'UNE NOTE
    // =================================================

    function approveResult(id) {

        const result = results.find(
            item => item.id === id
        );

        if (!result) {

            alert("Resultat introuvable.");

            return;

        }

        const enteredScore = prompt(

            "Verifiez et confirmez la note sur " +
            result.maxPoints,

            result.proposedScore !== null
                ? String(result.proposedScore)
                : ""

        );

        if (
            enteredScore === null ||
            enteredScore.trim() === ""
        ) {

            return;

        }

        const score =
            Number(enteredScore.replace(",", "."));

        if (
            !Number.isFinite(score) ||
            score < 0 ||
            score > result.maxPoints
        ) {

            alert("Veuillez entrer une note valide.");

            return;

        }

        if (
            !confirm(
                "Confirmer definitivement cette note ?"
            )
        ) {

            return;

        }

        result.finalScore = score;

        result.status = "approved";

        saveResults();

        displayResults();

        updateDashboard();

        alert("La note a ete validee.");

        if (analysisResult) {
            analysisResult.classList.add("hidden");
        }

    }


    // =================================================
    // 15. MISE A JOUR DU TABLEAU DE BORD
    // =================================================

    function updateDashboard() {

        const copies = results.length;

        const pending = results.filter(
            result => result.status === "pending"
        ).length;

        const approved = results.filter(
            result => result.status === "approved"
        ).length;

        const students = profiles.length;


        const statCopies =
            document.getElementById("statCopies");

        const statPending =
            document.getElementById("statPending");

        const statApproved =
            document.getElementById("statApproved");

        const statStudents =
            document.getElementById("statStudents");


        if (statCopies) {
            statCopies.textContent = copies;
        }

        if (statPending) {
            statPending.textContent = pending;
        }

        if (statApproved) {
            statApproved.textContent = approved;
        }

        if (statStudents) {
            statStudents.textContent = students;
        }

    }


    // =================================================
    // 16. INITIALISATION
    // =================================================

    if (currentTeacher) {

        showApplication();

    } else {

        if (loginView) {
            loginView.classList.remove("hidden");
        }

        if (appView) {
            appView.classList.add("hidden");
        }

    }

    console.log(
        "EduCorrect AI : JavaScript initialise avec succes."
    );

});
