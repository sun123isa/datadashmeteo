const CLE_API = '1fdaf89219d6aec77ff971850770cba2';
const VILLE_PAR_DEFAUT = 'Brazzaville';

let historique = JSON.parse(localStorage.getItem('meteo_historique')) || [];

const nomVilleEl = document.getElementById('nomVille');
const temperatureEl = document.getElementById('temperature');
const descriptionEl = document.getElementById('description');
const humiditeEl = document.getElementById('humidite');
const ventEl = document.getElementById('vent');
const iconeEl = document.getElementById('iconeMeteo');
const conteneurPrevisions = document.getElementById('conteneurPrevisions');
const tagsHistorique = document.getElementById('tagsHistorique');
const inputVille = document.getElementById('inputVille');
const btnRecherche = document.getElementById('btnRechercheVille');

// -------- FONCTIONS AVEC PROMISES --------

// Fonction pour chercher la météo avec une Promise
function chercherMeteoAvecPromise(ville) {
    return new Promise(function(resoudre, rejeter) {
        if (!ville.trim()) {
            rejeter(new Error('Veuillez entrer une ville'));
            return;
        }
        
        document.getElementById('widgetPrincipal').style.opacity = '0.5';
        
        fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(ville)}&appid=${CLE_API}&units=metric&lang=fr`)
            .then(function(reponse) {
                if (!reponse.ok) {
                    rejeter(new Error('Ville non trouvée'));
                }
                return reponse.json();
            })
            .then(function(donnees) {
                resoudre(donnees);
            })
            .catch(function(erreur) {
                rejeter(erreur);
            });
    });
}

// Fonction pour charger les prévisions avec une Promise
function chargerPrevisionsAvecPromise(ville) {
    return new Promise(function(resoudre, rejeter) {
        conteneurPrevisions.innerHTML = `
            <div class="loader" style="grid-column:1/-1;padding:20px;">
                <div class="spinner" style="width:30px;height:30px;"></div>
                <p>Chargement des prévisions...</p>
            </div>
        `;
        
        fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(ville)}&appid=${CLE_API}&units=metric&lang=fr&cnt=40`)
            .then(function(reponse) {
                if (!reponse.ok) {
                    rejeter(new Error('Erreur prévisions'));
                }
                return reponse.json();
            })
            .then(function(donnees) {
                resoudre(donnees);
            })
            .catch(function(erreur) {
                rejeter(erreur);
            });
    });
}

// Fonction pour mettre à jour l'affichage (version Promise)
function mettreAJourAffichageMeteo(donnees) {
    return new Promise(function(resoudre) {
        const nomVille = donnees.name;
        sauvegarderHistorique(nomVille);

        nomVilleEl.textContent = donnees.name;
        temperatureEl.textContent = `${arrondirTemp(donnees.main.temp)}°C`;
        descriptionEl.textContent = donnees.weather[0].description;
        humiditeEl.textContent = donnees.main.humidity;
        ventEl.textContent = Math.round(donnees.wind.speed * 3.6);
        iconeEl.src = `https://openweathermap.org/img/wn/${donnees.weather[0].icon}@2x.png`;
        iconeEl.alt = donnees.weather[0].description;
        
        document.getElementById('widgetPrincipal').style.opacity = '1';
        resoudre(nomVille);
    });
}

// Fonction pour afficher les prévisions (version Promise)
function afficherPrevisionsAvecPromise(donnees) {
    return new Promise(function(resoudre) {
        const previsions = [];
        for (let i = 0; i < donnees.list.length; i++) {
            if (donnees.list[i].dt_txt.includes('12:00:00')) {
                previsions.push(donnees.list[i]);
                if (previsions.length === 5) break;
            }
        }
        
        if (previsions.length === 0) {
            conteneurPrevisions.innerHTML = '<div style="color:#94a3b8;text-align:center;padding:20px;">Prévisions non disponibles</div>';
            resoudre();
            return;
        }
        
        let html = '';
        for (let i = 0; i < previsions.length; i++) {
            const jour = previsions[i];
            const date = new Date(jour.dt * 1000);
            const jourSemaine = date.toLocaleDateString('fr-FR', { weekday: 'short' });
            
            html += `
                <div class="jour-prevision">
                    <div class="jour">${jourSemaine}</div>
                    <img src="https://openweathermap.org/img/wn/${jour.weather[0].icon}.png" alt="${jour.weather[0].description}">
                    <div class="temp">${arrondirTemp(jour.main.temp)}°C</div>
                    <div class="desc">${jour.weather[0].description}</div>
                </div>
            `;
        }
        conteneurPrevisions.innerHTML = html;
        resoudre();
    });
}

// -------- FONCTIONS SIMPLES (sans Promise) --------

function arrondirTemp(temp) {
    return Math.round(temp);
}

function afficherHistorique() {
    if (historique.length === 0) {
        tagsHistorique.innerHTML = '<span style="color:#64748b; font-size:0.9rem;">Aucune recherche</span>';
        return;
    }
    
    let html = '';
    for (let i = 0; i < historique.length; i++) {
        html += `<span class="tag" data-ville="${historique[i]}">${historique[i]}</span>`;
    }
    tagsHistorique.innerHTML = html;
    
    const tags = document.querySelectorAll('.tag');
    for (let i = 0; i < tags.length; i++) {
        tags[i].addEventListener('click', function() {
            const ville = this.dataset.ville;
            inputVille.value = ville;
            chercherEtAfficherMeteo(ville);
        });
    }
}

function sauvegarderHistorique(ville) {
    for (let i = 0; i < historique.length; i++) {
        if (historique[i].toLowerCase() === ville.toLowerCase()) {
            historique.splice(i, 1);
            break;
        }
    }
    
    historique.unshift(ville);
    if (historique.length > 5) historique.pop();
    
    localStorage.setItem('meteo_historique', JSON.stringify(historique));
    afficherHistorique();
}

// -------- FONCTIONS GLOBALES --------

function chercherEtAfficherMeteo(ville) {
    chercherMeteoAvecPromise(ville)
        .then(function(donnees) {
            return mettreAJourAffichageMeteo(donnees);
        })
        .then(function(nomVille) {
            return chargerPrevisionsAvecPromise(nomVille);
        })
        .then(function(donneesPrevisions) {
            return afficherPrevisionsAvecPromise(donneesPrevisions);
        })
        .catch(function(erreur) {
            document.getElementById('widgetPrincipal').innerHTML = `
                <div class="erreur" style="grid-column:1/-1;padding:20px;">
                    ❌ ${erreur.message}
                </div>
            `;
        });
}

// -------- ÉVÉNEMENTS --------

btnRecherche.addEventListener('click', function() {
    chercherEtAfficherMeteo(inputVille.value);
});

inputVille.addEventListener('keyup', function(e) {
    if (e.key === 'Enter') {
        chercherEtAfficherMeteo(inputVille.value);
    }
});

// -------- DÉMARRAGE --------
if (CLE_API === 'votre_cle_openweather') {
    document.getElementById('widgetPrincipal').innerHTML = 
        '<div class="erreur" style="grid-column:1/-1;padding:20px;">⚠️ Configurez votre clé API OpenWeatherMap dans le script.</div>';
} else {
    afficherHistorique();
    chercherEtAfficherMeteo(VILLE_PAR_DEFAUT);
}