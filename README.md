# ProQuest: LLM-powered semantic exploration of the Universal Protein Resource

ProQuest helps researchers search the [UniProt Knowledgebase (UniProtKB)](https://www.uniprot.org/)
and ask questions about proteins in plain English. You can start with a question,
an amino acid sequence, or both.

[Try the web demo](https://proquest.ngrok.app) · [Study data](https://doi.org/10.5281/zenodo.25497596) · [Local setup](#run-proquest-locally)

## What can I do with ProQuest?

| Tool | Example | How it works |
| --- | --- | --- |
| **ProteinSearch** | Which human proteins are involved in the response to low oxygen levels? | A large language model (LLM) turns your question into a UniProt query and returns matching records. |
| **SeqSim** | I have a protein sequence. Which proteins are similar to it? | ProtT5 turns the sequence into a list of numbers. SeqSim uses this list to find similar proteins in Swiss-Prot and compares their sequences. |
| **ProteinChat** | What does this protein do? | You can add a sequence to your question. ProteinChat finds relevant UniProt records and uses them to write an answer. |

Check the UniProt records before you use an answer in your research. A model can
miss important details or make mistakes.

![Overview of ProteinSearch, SeqSim and ProteinChat](https://github.com/user-attachments/assets/3a92f369-12b2-40a4-bcf2-a01f05091f29)

## How ProQuest retrieves protein records

**ProteinSearch** translates your question into a Solr query and runs it
against UniProtKB.

**SeqSim** converts your sequence into a ProtT5 embedding. It uses Annoy to
find similar Swiss-Prot embeddings, then reranks the matches by full-length
sequence alignment (Needleman–Wunsch).

**ProteinChat** uses retrieval-augmented generation (RAG). It gives the LLM
your question and selected records, then asks it to cite protein IDs.

- **With a sequence**, ProteinChat selects records using SeqSim.
- **With text alone**, it prioritizes exact UniProt accession matches, then
  combines the three rankings below. Records found by multiple methods get a boost.

| Hybrid search method | What it matches |
| --- | --- |
| Dense retrieval | Similar meanings, even with different wording, using Nomic embeddings in Chroma. |
| BM25 | Query terms, with more weight given to rare terms. |
| Full-text search (FTS) | Exact identifiers such as gene symbols and EC numbers, then other keywords, using SQLite FTS5. |

## Study and data

### Manuscript
*ProQuest: LLM-powered semantic exploration of the Universal Protein Resource*

Melike Akkaya, Rauf Yanmaz, Sezin Yavuz, Maria J. Martin and Tunca Doğan

The study tests how well ProQuest finds protein records, compares sequences
and answers questions. For ProteinChat, the study compares answers from models
that use UniProt records with answers from models that receive only the question
and any input sequence.

| Resource | What it contains |
| --- | --- |
| [Study data and results on Zenodo](https://doi.org/10.5281/zenodo.25497596) | Test questions, model answers, scores and analysis scripts for the revised manuscript |
| [Search files on Zenodo](https://doi.org/10.5281/zenodo.25532746) | Reference data and ready-to-use search indexes for the app |
| [ProteinSearch evaluation](test/proteinsearch_evaluation/README.md) | Instructions and results for 120 questions and six models |
| [Data and reproducibility guide](DATA_AND_REPRODUCIBILITY_MANIFEST.md) | File sizes, checksums and steps to rebuild the indexes |
| [Original study data on Figshare](https://doi.org/10.6084/m9.figshare.32885441) | Data from the first submission |

Use the same data release as the study when you compare results. The revised
ProteinSearch tests used UniProtKB 2026_04. The local sequence files use
Swiss-Prot 2025_02. The FASTA file has 572,970 entries and the Annoy index has
572,607 vectors. The two files cover slightly different sets of proteins.

## Run ProQuest locally

You need Python 3.10 or later, Conda, Node.js and npm. Start each step in the
project folder. The first run may take several minutes while the app loads
the models and search indexes.

### 1. Prepare the data

Download the [search files](https://doi.org/10.5281/zenodo.25532746) and unpack
them in `backend/asset/`. Check the files against the
[data guide](DATA_AND_REPRODUCIBILITY_MANIFEST.md).

### 2. Set up Python

Choose one method and run it from the project root.

**Option A — Lab setup script**

Check the Conda path and CUDA 12.6 PyTorch build in the
[setup script](config/setUpBackEndEnv.sh). Adjust both as needed.

```bash
bash config/setUpBackEndEnv.sh
conda activate env
python -m pip install fastapi uvicorn python-dotenv pandas parasail
```

**Option B — Install from [requirements.txt](config/requirements.txt)**

This file pins the direct dependencies used on Anzu, including the CUDA 12.6
builds of PyTorch and torchvision. Use a separate Python 3.11 environment
because the pinned NumPy version requires Python 3.11 or later.

```bash
conda create -n proquest-anzu python=3.11 -y
conda activate proquest-anzu
python -m pip install -r config/requirements.txt
python -m spacy download en_core_web_sm
```

### 3. Start the API

```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Keep this terminal open. When the data has loaded, open the
[health check](http://127.0.0.1:8000/health) to see if the API is ready.

### 4. Start the web app

Open a second terminal in the project folder.

```bash
cd frontend
npm install
npm start
```

Open [ProQuest](http://localhost:3000). For ProteinSearch and ProteinChat,
choose a provider and model, then enter your own API key or use a server key
if available. SeqSim runs locally without an LLM API key.

For a shared server, see the [deployment guide](deploy/DEPLOYMENT.md).
It covers startup after a reboot, health checks and automatic restarts.

## API endpoints

With the API running at `http://127.0.0.1:8000`, open the
[interactive docs](http://127.0.0.1:8000/docs) to view schemas and try requests.

| Method | Path | Returns |
| --- | --- | --- |
| POST | `/llm_query` | Solr query and matching UniProt records |
| POST | `/vector_search` | Sequence matches, timings and Gene Ontology enrichment results |
| POST | `/rag_order` | Answer, supporting protein IDs and suggested follow-ups |
| POST | `/rag_order/protein_info` | Names, organisms and other metadata for the supplied protein IDs |
| GET | `/available_api_keys` | Server key availability by provider, optionally filtered by `model`. Key values stay private. |
| GET | `/health` | `{"status":"ok"}` once startup completes |

## API keys and model configuration

The [model catalog](frontend/src/modelCatalog.json) defines supported models,
server key availability and model retirement dates. Both the frontend and
backend use this configuration.

### Server keys (optional)

1. Copy [config/env.example](config/env.example) to `backend/.env` and add
   your provider keys. **Never commit this file.**
2. For OpenAI, also set `PROQUEST_OPENAI_MODEL` to the value of
   `OPENAI_EMBEDDED_MODEL` in [backend/main.py](backend/main.py).

## License

The code is available under the [GNU General Public License v3.0](LICENSE).
Copyright © 2024–2026 HUBioDataLab, Hacettepe University.

The UniProt Consortium provides UniProtKB data under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The study data and
results on Zenodo use the same license.
