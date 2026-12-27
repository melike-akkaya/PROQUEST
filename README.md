# ProQuest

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

The [setup script](config/setUpBackEndEnv.sh) uses the lab server's Conda path
and a PyTorch build for CUDA 12.6. Before you run it, change the path and
choose a PyTorch build that works on your computer.

```bash
bash config/setUpBackEndEnv.sh
conda activate env
python -m pip install fastapi uvicorn python-dotenv pandas parasail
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
choose a provider and model, then enter your API key. SeqSim runs locally
without an LLM API key.

For a shared server, see the [deployment guide](deploy/DEPLOYMENT.md).
It covers startup after a reboot, health checks and automatic restarts.
The [model catalog](frontend/src/modelCatalog.json) lists the models available
in both the web app and the API. Only models in `storedKeyModels` can use a
server key. See [the example settings](config/env.example) for key names.
Keep real keys in `backend/.env` and never commit this file.

## License

The code is available under the [GNU General Public License v3.0](LICENSE).
Copyright © 2024–2026 HUBioDataLab, Hacettepe University.

The UniProt Consortium provides UniProtKB data under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The study data and
results on Zenodo use the same license.
