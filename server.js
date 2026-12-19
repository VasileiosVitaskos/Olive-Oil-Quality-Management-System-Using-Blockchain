require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const Web3 = require('web3');
const HDWalletProvider = require('@truffle/hdwallet-provider');

const PORT = 3000;
const CSV_FILE = path.join(__dirname, 'data', 'oliveoil_data.csv');
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || '0x865dd686CB31482366A24Fb12fe19D8527032036';

// same order as the arguments of addNumber() in OliveOilContract.sol
const FIELDS = [
    'Acidity', 'K268', 'K232', 'Dissadvantagemd', 'Polyphenols', 'VitaminE',
    'Pesticides', 'Fertilizers', 'DehydratedSterols', 'Temperature', 'Plasticizers'
];

// solidity has no decimals: every value goes on chain x1000 and comes back /1000
const SCALE = 1000;

if (!process.env.MNEMONIC || !process.env.INFURA_API_KEY) {
    console.error('MNEMONIC and INFURA_API_KEY are missing. Copy .env.example to .env and fill them in.');
    process.exit(1);
}

const provider = new HDWalletProvider(process.env.MNEMONIC, `https://sepolia.infura.io/v3/${process.env.INFURA_API_KEY}`);
const web3 = new Web3(provider);
const contract = new web3.eth.Contract(require('./contracts/OliveOilContractABI.json'), CONTRACT_ADDRESS);

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const samples = {};

function checkOilQuality(s) {
    const failed = [];
    if (s.Acidity > 0.8) failed.push('acidity');
    if (s.K268 > 0.22) failed.push('K268');
    if (s.K232 > 2.5) failed.push('K232');
    if (s.Dissadvantagemd > 0) failed.push('median of defects');
    if (s.Polyphenols < 5) failed.push('polyphenols');
    if (s.VitaminE < 20) failed.push('vitamin E');
    if (s.Pesticides > 0) failed.push('pesticides');
    if (s.Fertilizers > 0) failed.push('fertilizers');
    if (s.DehydratedSterols > 0) failed.push('dehydrated sterols');
    if (s.Temperature >= 27) failed.push('temperature');
    if (s.Plasticizers > 0) failed.push('plasticizers');
    if (failed.length === 0) return { passed: true };
    return { passed: false, failureReason: failed.join(', ') };
}

function readCSV(file) {
    return new Promise((resolve, reject) => {
        const rows = [];
        fs.createReadStream(file)
            .pipe(csv())
            .on('data', (row) => rows.push(row))
            .on('end', () => resolve(rows))
            .on('error', reject);
    });
}

async function uploadSamples() {
    const rows = await readCSV(CSV_FILE);
    const accounts = await web3.eth.getAccounts();

    for (const row of rows) {
        const code = parseInt(row.Number);
        const sample = {};
        for (const f of FIELDS) {
            sample[f] = parseFloat(row[f]);
        }
        if (FIELDS.some((f) => isNaN(sample[f]))) {
            console.error(`sample ${code}: bad value in the csv, skipped`);
            continue;
        }
        samples[code] = sample;

        const onChain = FIELDS.map((f) => Math.round(sample[f] * SCALE));
        try {
            const tx = await contract.methods.addNumber(code, ...onChain).send({ from: accounts[0] });
            console.log(`sample ${code} written, tx ${tx.transactionHash}`);
        } catch (err) {
            console.error(`sample ${code} not written: ${err.message}`);
        }
    }
    console.log(`csv done, ${Object.keys(samples).length} samples loaded`);
}

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/getData/:number', async (req, res) => {
    const code = parseInt(req.params.number);
    if (isNaN(code)) {
        return res.status(400).send('Invalid number.');
    }
    try {
        const raw = await contract.methods.getNumberData(code).call();
        const sample = { Number: code };
        FIELDS.forEach((f, i) => {
            sample[f] = Number(raw[i]) / SCALE;
        });
        res.json({ ...sample, QualityCheck: checkOilQuality(sample) });
    } catch (err) {
        if (String(err.message).includes('No data exists')) {
            return res.status(404).send('No data on the blockchain for this number.');
        }
        console.error('read from contract failed:', err.message);
        res.status(500).send('Error reading from the blockchain.');
    }
});

app.get('/checkQuality/:number', (req, res) => {
    const sample = samples[parseInt(req.params.number)];
    if (!sample) {
        return res.status(404).send('No data for this number.');
    }
    res.json(checkOilQuality(sample));
});

app.listen(PORT, () => {
    console.log(`open http://localhost:${PORT}`);
});

uploadSamples().catch((err) => {
    console.error('could not load the csv:', err.message);
});
