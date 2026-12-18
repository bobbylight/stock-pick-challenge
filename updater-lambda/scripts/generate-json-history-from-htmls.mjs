#!/usr/bin/node
//
// generate-json-history-from-htmls.mjs - Generates a JSON file
// containing all data in the ${dir} folder.
//

import fs from 'fs'
import { parse } from 'node-html-parser'

const history = {}
const displayNames = {
    '^dji': 'Dow Jones',
    '^gspc': 'S&P 500',
    '^ixic': 'Nasdaq',
    '^rut': 'Russel 2000',
    arkg: 'ARK Genomic Revolution ETF',
    arkk: 'ARK Innovation ETF',
}

const dir = '/tmp/html'

const files = fs.readdirSync(dir).sort()

// Tickers we couldn't get usable data for. Any of these fails the run rather than
// writing incomplete data, since downstream portfolio histories silently skip days
// with missing prices.
const errors = []

for (const file of files) {

    // Initialize the history entry to an empty array
    const ticker = file.substring(0, file.lastIndexOf('.'))
    history[ticker] = {
        name: displayNames[ticker] ?? ticker,
        history: []
    }

    // 2026-12-17 - Yahoo's price widget emits closing tags with whitespace before the
    // '>' (e.g. "</style\n\t\t\t>"). node-html-parser doesn't recognize these, and treats
    // the rest of the document as the <style> element's text, so normalize them.
    const text = fs.readFileSync(`${dir}/${file}`, {encoding: 'utf8', flag: 'r'})
        .replace(/<\/([a-z][a-z0-9-]*)\s+>/gi, '</$1>')
    const root = parse(text)

    // 2024-12-14 - there's currently a single table on this page
    //console.log(root.querySelector('tbody'))
    const tbody = root.querySelector('tbody')
    if (!tbody) {
        // Look for manually-created data, such as last-known data after a buyout
        const buyoutFile = `${import.meta.dirname}/../buyout-partial-datas/${ticker}.json`
        if (fs.existsSync(buyoutFile)) {
            const buyoutData = JSON.parse(fs.readFileSync(buyoutFile, {encoding: 'utf8', flag: 'r'}))
            history[ticker].history = buyoutData.history
        } else {
            errors.push(`${ticker}: no history table found in ${dir}/${file}, and no buyout data file exists`)
        }
        continue
    }

    // Iterate through each row
    const rows = tbody.querySelectorAll('tr')
    rows.forEach(row => {

        // TODO: Handle dividends somehow? Would be nice to add to user balances
        const tds = row.querySelectorAll('td')
        if (tds.length !== 7) {
            //console.log(`[note]: ticker=${ticker}: Skipping apparent event row: ${row.outerHTML}`)
            return
        }

        const date = new Date(tds[0].text)
        const record = {
            date: Number.isNaN(date.getTime()) ? null : date.toISOString().substring(0, 10),
            open: parseFloat(tds[1].text.replaceAll(',', '')),
            high: parseFloat(tds[2].text.replaceAll(',', '')),
            low: parseFloat(tds[3].text.replaceAll(',', '')),
            close: parseFloat(tds[4].text.replaceAll(',', '')),
            'adj close': parseFloat(tds[5].text.replaceAll(',', '')),
            // Can legitimately be missing ("-"), e.g. for some indexes
            volume: parseFloat(tds[6].text.replaceAll(',', '')),
        }

        // The date and close prices are what portfolio values are computed from
        if (!record.date || !Number.isFinite(record.close) || !Number.isFinite(record['adj close'])) {
            errors.push(`${ticker}: unparseable row: ${tds.map(td => td.text.trim()).join(' | ')}`)
            return
        }

        history[ticker].history.unshift(record)
    })

    if (!history[ticker].history.length) {
        errors.push(`${ticker}: history table in ${dir}/${file} has no price rows`)
    }
}

if (errors.length) {
    console.error(`[error]: couldn't get usable history for ${errors.length} ticker(s), not writing ticker history:`)
    errors.forEach(error => console.error(`  ${error}`))
    process.exit(1)
}

fs.writeFileSync('/tmp/ticker-history.json', JSON.stringify(history, null, 2))
