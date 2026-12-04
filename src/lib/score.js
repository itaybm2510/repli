import { clamp, fmt } from './utils.js'

/**
 * Repli Score (0–100)
 *  דירוג     — 50 נק׳ : 3.0★ ומטה = 0, 5.0★ = 50
 *  נפח       — 20 נק׳ : לוגריתמי, 400+ ביקורות = מלא
 *  תחרותיות  — 20 נק׳ : דירוג ונפח ביחס לממוצע 3 המתחרים
 *  מענה      — 10 נק׳ : אחוז ביקורות שנענו (כשהנתון זמין; אחרת ניטרלי)
 */
export function computeScore({ business, competitors = [], pendingReplies = null }) {
  const rating = Number(business.rating) || 0
  const count = Number(business.reviewCount) || 0

  const ratingPts = clamp((rating - 3) / 2) * 50
  const volumePts = clamp(Math.log10(count + 1) / Math.log10(400)) * 20

  let compPts = 10
  if (competitors.length) {
    const avgR = competitors.reduce((s, c) => s + (c.rating || 0), 0) / competitors.length
    const avgC = competitors.reduce((s, c) => s + (c.reviewCount || 0), 0) / competitors.length
    const rDelta = rating - avgR
    const cRatio = Math.log10((count + 1) / (avgC + 1))
    compPts = clamp(0.5 + rDelta * 0.9 + cRatio * 0.35) * 20
  }

  let replyPts = 6
  if (pendingReplies != null) {
    const recent = Math.max(10, Math.min(count, 30))
    replyPts = clamp(1 - pendingReplies / recent) * 10
  }

  const total = Math.round(ratingPts + volumePts + compPts + replyPts)
  return {
    score: clamp(total, 0, 100),
    breakdown: [
      { key: 'rating', label: 'דירוג', pts: Math.round(ratingPts), max: 50 },
      { key: 'volume', label: 'נפח ביקורות', pts: Math.round(volumePts), max: 20 },
      { key: 'comp', label: 'מול מתחרים', pts: Math.round(compPts), max: 20 },
      { key: 'reply', label: 'מענה', pts: Math.round(replyPts), max: 10 },
    ],
  }
}

export function scoreLabel(score) {
  if (score >= 85) return { text: 'מצוין', tone: 'good' }
  if (score >= 70) return { text: 'טוב — יש מה לחזק', tone: 'good' }
  if (score >= 50) return { text: 'בינוני — מאבד לקוחות', tone: 'warn' }
  return { text: 'בסיכון', tone: 'bad' }
}

export function buildInsights({ business, competitors = [], reviews = [], pendingReplies = null }) {
  const out = []
  const leader = [...competitors].sort((a, b) => (b.rating - a.rating) || (b.reviewCount - a.reviewCount))[0]

  if (leader && leader.rating > business.rating) {
    const gap = (leader.rating - business.rating).toFixed(1)
    out.push({
      tone: 'bad',
      title: `${leader.name} מוביל ב-${gap}★`,
      text: 'לקוח שמשווה בגוגל מפות רואה את שניכם זה לצד זה — ובוחר בדירוג הגבוה יותר. כל עשירית כוכב היא אחוזי המרה.',
    })
  } else if (leader) {
    out.push({
      tone: 'good',
      title: 'הדירוג שלך מוביל באזור',
      text: `אתה מעל ${leader.name}. עכשיו המטרה היא להגן על הפער — ביקורת שלילית אחת שלא נענתה יכולה למחוק אותו.`,
    })
  }

  const maxCount = Math.max(0, ...competitors.map((c) => c.reviewCount || 0))
  if (maxCount > business.reviewCount * 1.3) {
    out.push({
      tone: 'warn',
      title: `פי ${fmt(maxCount / Math.max(1, business.reviewCount), 1)} פחות ביקורות מהמוביל`,
      text: 'נפח ביקורות הוא אות אמון ואות דירוג במפות. בלי מערכת איסוף קבועה, הפער רק גדל.',
    })
  }

  if (pendingReplies != null && pendingReplies > 0) {
    out.push({
      tone: 'bad',
      title: `${pendingReplies} ביקורות בלי מענה`,
      text: 'גוגל ממליצה לבעלי עסקים להגיב לביקורות, ולקוחות קוראים את התגובות. שתיקה מול ביקורת שלילית נקראת כהודאה.',
    })
  }

  const negatives = reviews.filter((r) => r.rating <= 3).length
  if (negatives) {
    out.push({
      tone: 'warn',
      title: `${negatives} ביקורות ביקורתיות בין האחרונות`,
      text: 'אלה הביקורות שלקוחות חדשים קוראים ראשונות. תגובה מקצועית ואמפתית הופכת אותן להוכחה שאכפת לך.',
    })
  }

  return out.slice(0, 3)
}
