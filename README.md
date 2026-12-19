```text
  ___   _      ___ __     __ _____      ___   ___  _
 / _ \ | |    |_ _|\ \   / /| ____|    / _ \ |_ _|| |
| | | || |     | |  \ \ / / |  _|     | | | | | | | |
| |_| || |___  | |   \ V /  | |___    | |_| | | | | |___
 \___/ |_____||___|   \_/   |_____|    \___/ |___||_____|

+----------------------------------------------------------------------+
|  olive oil quality checks on a smart contract  ::  proof of concept  |
|  ethereum sepolia testnet  ::  solidity + node.js                    |
+----------------------------------------------------------------------+
```

this is the code behind the demo application of our paper:

> V. Vitaskos, K. Demestichas, S. Karetsos, C. Costopoulou,
> **Blockchain and Internet of Things Technologies for Food Traceability
> in Olive Oil Supply Chains**, *Sensors* 24(24), 8189, 2024.
> [doi:10.3390/s24248189](https://doi.org/10.3390/s24248189)

Informatics Laboratory, Agricultural University of Athens.

it is a proof of concept, not a product. it shows one idea: the lab results
of an olive oil sample go on a public blockchain once, and after that
anyone can read them and check the quality, and nobody can change them
quietly.


## how it works

there are two actors. a certified laboratory, which writes the results of
each sample, and the users (consumers, the state, traders), who only read
them.

1. the lab results are in `data/oliveoil_data.csv`, one row per sample.
2. on start, `server.js` reads the csv and writes every sample to the smart
   contract (`contracts/OliveOilContract.sol`) on sepolia. solidity has no decimals,
   so every value is stored x1000 and divided back by 1000 when read.
3. `public/index.html` asks for a sample number and shows either the quality
   check or the full data, as it is read back from the chain.


## the 11 quality parameters

a sample passes only if all of them are inside the limit. these are the
limits the demo uses (`checkOilQuality()` in `server.js`):

| # | parameter                          | csv column          | fails when  |
|---|------------------------------------|---------------------|-------------|
| 1 | acidity                            | `Acidity`           | > 0.8       |
| 2 | K268                               | `K268`              | > 0.22      |
| 3 | K232                               | `K232`              | > 2.5       |
| 4 | median of defects                  | `Dissadvantagemd`   | > 0         |
| 5 | polyphenol content                 | `Polyphenols`       | < 5         |
| 6 | alpha-tocopherols (vitamin E)      | `VitaminE`          | < 20        |
| 7 | pesticide residues                 | `Pesticides`        | > 0         |
| 8 | fertilizer residues                | `Fertilizers`       | > 0         |
| 9 | dehydrated sterols (adulteration)  | `DehydratedSterols` | > 0         |
|10 | temperature at extraction (°C)     | `Temperature`       | >= 27       |
|11 | plasticizers                       | `Plasticizers`      | > 0         |


## run it

you need node.js, a [metamask](https://metamask.io/) wallet with some
sepolia test ETH, and an [infura](https://www.infura.io/) project id.

**1. deploy the contract** (or skip this and use the address already in
`.env.example`)

- open [remix](https://remix.ethereum.org/), create a file and paste
  `contracts/OliveOilContract.sol` in it. the contract inside is called
  `NumberChecker`.
- compiler 0.8.0, optimization on, 200 runs. compile.
- deploy & run, environment "Injected Provider - MetaMask", network
  sepolia. deploy, and keep the address.
- if you change the contract, copy the new ABI into
  `contracts/OliveOilContractABI.json`.

**2. settings**

    cp .env.example .env

and fill in your wallet's mnemonic, your infura project id and, if you
deployed your own, the contract address.

**3. start**

    npm install
    npm start

then open http://localhost:3000 and try the numbers 1 to 5.


## files

    contracts/
      OliveOilContract.sol       the smart contract
      OliveOilContractABI.json   its ABI, used by the server
    data/
      oliveoil_data.csv          5 example samples
    public/
      index.html, styles.css     the page
      background-image.jpg       the page background
    server.js                    reads the csv, writes to the chain, serves public/


## limits of the demo

- testnet only. nothing here was made for mainnet or real money.
- every start writes all the csv samples to the chain again, so it spends
  a little test ETH each time.
- anyone can call `addNumber()`. in a real system only the certified lab
  should be allowed to write.
- the data are 5 example samples, not real measurements of a real batch.


## license and citation

GPL-3.0, see `LICENSE`. if you use this code, please cite the paper:

    @article{vitaskos2024olive,
      author  = {Vitaskos, Vassilios and Demestichas, Konstantinos and
                 Karetsos, Sotirios and Costopoulou, Constantina},
      title   = {Blockchain and Internet of Things Technologies for Food
                 Traceability in Olive Oil Supply Chains},
      journal = {Sensors},
      volume  = {24},
      number  = {24},
      pages   = {8189},
      year    = {2024},
      doi     = {10.3390/s24248189}
    }

```text
                              -- EOF --
```
