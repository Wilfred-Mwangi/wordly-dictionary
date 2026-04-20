// get elements from page
let form = document.getElementById('searchForm');
let input = document.getElementById('wordInput');
let resultsDiv = document.getElementById('results');
let searchButton = document.querySelector('button');

let api = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

function escapeHtml(txt) {
    if (!txt) return '';
    return txt.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// get audio url
function getAudioUrl(phonetics) {
    if (!phonetics) return null;
    for (let p of phonetics) {
        if (p.audio && p.audio != '') { 
            return p.audio;
        }
    }
    return null;
}

// show the word data
function showData(data) {
    let word = data.word;
    let phonetic = data.phonetic || '';
    let audio = getAudioUrl(data.phonetics);
    let meanings = data.meanings || [];
    let source = data.sourceUrls ? data.sourceUrls[0] : null;

    let html = '<div style="text-align:center">';
    html += '<h2 class="word-title">' + escapeHtml(word) + '</h2>';
    if (phonetic) {
        html += '<div class="phonetic">/' + escapeHtml(phonetic) + '/</div>';
    }
    if (audio) {
        html += '<button class="play-btn" data-audio="' + escapeHtml(audio) + '">Play Audio</button>';
    }
    html += '</div>';

    if (meanings.length == 0) {   
        html += '<div class="error-message">No definitions found.</div>';
    } else {
        for (let i = 0; i < meanings.length; i++) {
            let m = meanings[i];
            let part = m.partOfSpeech || 'unknown';
            let definitions = m.definitions || [];
            let synonyms = m.synonyms || [];

            html += '<div class="part-of-speech">' + escapeHtml(part) + '</div>';

            // show up to 3 definitions
            for (let d = 0; d < Math.min(definitions.length, 3); d++) {
                let def = definitions[d];
                html += '<div class="definition">';
                html += '<div>' + escapeHtml(def.definition) + '</div>';
                if (def.example) {
                    html += '<div class="example">Example: "' + escapeHtml(def.example) + '"</div>';
                }
                html += '</div>';
            }

            // synonyms as clickable tags
            if (synonyms.length > 0) {
                html += '<div class="synonyms"><strong>Similar:</strong> ';
                for (let s = 0; s < Math.min(synonyms.length, 5); s++) {
                    html += '<span class="synonym-tag" data-word="' + escapeHtml(synonyms[s]) + '">' + escapeHtml(synonyms[s]) + '</span>';
                }
                html += '</div>';
            }
        }
    }

    if (source) {
        html += '<div class="source-link">Source: <a href="' + escapeHtml(source) + '" target="_blank">' + escapeHtml(source) + '</a></div>';
    }

    resultsDiv.innerHTML = html;

    // add audio event
    let playBtn = document.querySelector('.play-btn');
    if (playBtn && playBtn.dataset.audio) {
        playBtn.addEventListener('click', function() {
            let audio = new Audio(playBtn.dataset.audio);
            audio.play().catch(function(e) { console.log('audio error'); });
        });
    }

    // synonym click
    let synTags = document.querySelectorAll('.synonym-tag');
    for (let t of synTags) {
        t.addEventListener('click', function() {
            input.value = t.getAttribute('data-word');
            form.dispatchEvent(new Event('submit'));
        });
    }
}

// show error
function showError(msg) {
    resultsDiv.innerHTML = '<div class="error-message">' + escapeHtml(msg) + '</div>';
}

// loading state
function setLoading(loading) {
    if (loading) {
        searchButton.disabled = true;
        searchButton.innerText = 'Searching...';
        resultsDiv.innerHTML = '<div class="loading"><p>Looking up word...</p></div>';
    } else {
        searchButton.disabled = false;
        searchButton.innerText = 'Search';
    }
}

// fetch from api
async function fetchWord(word) {
    let response = await fetch(api + encodeURIComponent(word));
    if (!response.ok) {
        if (response.status == 404) {
            throw new Error('"' + word + '" not found. Check spelling.');
        } else {
            throw new Error('API error. Try again.');
        }
    }
    let data = await response.json();
    return data[0];
}

// handle search
async function handleSearch(e) {
    e.preventDefault();
    let word = input.value.trim().toLowerCase();
    if (word == '') {   // using == instead of ===
        showError('Please type a word.');
        return;
    }
    setLoading(true);
    try {
        let wordData = await fetchWord(word);
        showData(wordData);
    } catch (err) {
        showError(err.message);
    } finally {
        setLoading(false);
    }
}

// set up event listeners
form.addEventListener('submit', handleSearch);
input.addEventListener('keypress', function(e) {
    if (e.key == 'Enter') {
        form.dispatchEvent(new Event('submit'));
    }
});
