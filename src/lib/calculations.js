/**
 * Calculates Dena-Paona (loan) balances per person.
 * Only transactions with category === 'loan' affect Dena-Paona:
 *   give + loan  => +amount (moves toward "আমি পাবো" / green)
 *   take + loan  => -amount (moves toward "আমি দেবো" / red)
 */
export function computePersonLedgers(transactions) {
  const map = new Map();

  for (const tx of transactions) {
    const name = String(tx.person || '').trim();
    if (!name) continue;
    if (!map.has(name)) {
      map.set(name, {
        person: name,
        net: 0,
        loanGiven: 0,
        loanTaken: 0,
        totalGiven: 0,
        totalTaken: 0,
        giftGiven: 0,
        responsibilityGiven: 0,
        txCount: 0,
        lastDate: tx.date,
        transactions: [],
      });
    }
    const entry = map.get(name);
    const amt = Number(tx.amount) || 0;
    entry.txCount += 1;
    entry.transactions.push(tx);
    if (tx.date > entry.lastDate) entry.lastDate = tx.date;

    if (tx.direction === 'give') {
      entry.totalGiven += amt;
      if (tx.category === 'loan') {
        entry.net += amt;
        if (!tx.isRepayment) entry.loanGiven += amt;
      } else if (tx.category === 'gift') {
        entry.giftGiven += amt;
      } else if (tx.category === 'responsibility') {
        entry.responsibilityGiven += amt;
      }
    } else if (tx.direction === 'take') {
      entry.totalTaken += amt;
      if (tx.category === 'loan') {
        entry.net -= amt;
        if (!tx.isRepayment) entry.loanTaken += amt;
      }
    }
  }

  const list = Array.from(map.values()).map((entry) => ({
    ...entry,
    transactions: entry.transactions.sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)),
  }));

  list.sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || b.lastDate.localeCompare(a.lastDate));

  let totalReceivable = 0; // আমি পাবো (Green)
  let totalPayable = 0;    // আমি দেবো (Red)

  for (const p of list) {
    if (p.net > 0) totalReceivable += p.net;
    else if (p.net < 0) totalPayable += Math.abs(p.net);
  }

  return {
    people: list,
    totalReceivable,
    totalPayable,
    netPosition: totalReceivable - totalPayable,
  };
}

/**
 * Calculates summaries per Project Card (e.g. গ্রামে বাড়ি বানানো, বাইক কেনা).
 */
export function computeProjectSummaries(projects, transactions) {
  return projects.map((project) => {
    const txs = transactions
      .filter((t) => t.projectId === project.id)
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

    let totalSpent = 0;
    let totalBorrowed = 0;
    let totalRepaid = 0;
    const byPerson = new Map();

    for (const tx of txs) {
      const amt = Number(tx.amount) || 0;
      const pName = String(tx.person || 'অন্যান্য').trim();
      if (!byPerson.has(pName)) {
        byPerson.set(pName, { person: pName, sent: 0, borrowed: 0, netLoan: 0 });
      }
      const p = byPerson.get(pName);

      if (tx.direction === 'give') {
        if (tx.category === 'loan' && tx.isRepayment) {
          totalRepaid += amt;
          p.netLoan += amt;
        } else {
          totalSpent += amt;
          p.sent += amt;
          if (tx.category === 'loan') p.netLoan += amt;
        }
      } else if (tx.direction === 'take') {
        if (tx.category === 'loan') {
          if (!tx.isRepayment) totalBorrowed += amt;
          p.borrowed += amt;
          p.netLoan -= amt;
        }
      }
    }

    const totalOwedOnProject = Array.from(byPerson.values())
      .filter((p) => p.netLoan < 0)
      .reduce((sum, p) => sum + Math.abs(p.netLoan), 0);

    const budget = Number(project.budget) || 0;
    const progress = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;

    return {
      ...project,
      txs,
      totalSpent,
      totalBorrowed,
      totalRepaid,
      totalOwedOnProject,
      progress,
      peopleBreakdown: Array.from(byPerson.values()).sort((a, b) => b.sent - a.sent || b.borrowed - a.borrowed),
    };
  });
}

export function computeOverallStats(transactions) {
  let totalGift = 0;
  let totalResponsibility = 0;
  let totalOther = 0;
  let totalGivenAll = 0;
  let totalTakenAll = 0;

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    if (tx.direction === 'give') {
      totalGivenAll += amt;
      if (tx.category === 'gift') totalGift += amt;
      if (tx.category === 'responsibility') totalResponsibility += amt;
      if (tx.category === 'other') totalOther += amt;
    } else {
      totalTakenAll += amt;
    }
  }

  return { totalGift, totalResponsibility, totalOther, totalGivenAll, totalTakenAll };
}
