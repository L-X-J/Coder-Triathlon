// A game day is charged once, when enrolling or when the next day starts.
// Saving or opening a panel never advances the course.
export const courseDays=15,courseCost=40

export function training(s,day=s.day){
  if(s.license>0)return null
  const credit=Math.min(6,Math.max(0,s.study||0))
  const start=s.courseStart
  const completed=start?Math.min(courseDays,credit+Math.max(0,day-start+1)):credit
  return {active:!!start,credit,start,completed,charged:!!start&&day>=start&&day<start+courseDays-credit,
    finished:!!start&&day>=start+courseDays-credit,remaining:courseDays-completed}
}
export const canStartToday=s=>s.energy>=courseCost&&s.minute<1320
export function enrol(s){
  if(s.license!==0||s.courseStart||s.summary||s.ended)return false
  const today=canStartToday(s)
  s.courseStart=s.day+(today?0:1)
  if(today)s.energy-=courseCost
  return true
}
export function nextEnergy(s,base){
  return Math.max(0,base-(training(s,s.day+1)?.charged?courseCost:0))
}
export function startDrivingDay(s){
  if(training(s)?.finished){
    s.license=12
    s.study=0
    s.courseStart=null
    s.passedDay=s.day
  }else if(s.day>1&&(s.day-1)%365===0&&s.license>0)s.license=12
}
export function trainingText(s){
  const course=training(s)
  if(!course)return '剩余驾驶分 '+s.license+' / 12'
  if(!course.active)return '网约车停运 · 待确认重考'
  if(s.day<course.start)return '网约车停运 · 明早开始重考'
  return '重考第 '+course.completed+' / '+courseDays+' 天 · '+(course.remaining?'今日体力已扣 '+courseCost:'明早复工')
}
export function validLicence(s){
  return Number.isInteger(s.license)&&s.license>=0&&s.license<=12&&
    (s.study==null||Number.isInteger(s.study)&&s.study>=0&&s.study<=6)&&
    (s.courseStart==null||s.license===0&&Number.isInteger(s.courseStart)&&s.courseStart>0&&
      s.courseStart<=s.day+1&&!training(s).finished)&&
    (s.license!==0||s.job?.k!==2&&s.vehicle!==2)
}
