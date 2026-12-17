export const scale = ["Excellent", "Very Good", "Good", "Average", "Poor"]
export type Subject = {id:string; course:string; questionCount:number; section:"Theory"|"Practical"}
export type Round = {year:string; round:string; status:"editable"|"submitted"|"draft"}
export type FeedbackForm = Pick<Round,"year"|"round"> & {courses:Subject[]; ratings:string[]; heldCommentId:string}
export type Answers = Record<string,string>
export type ReviewRow = Subject & {rating:string; comment:string; held:boolean}
export type Preview = {courses:ReviewRow[]; heldDraft:string; submitted:boolean; review:string}

export function validForm(f:FeedbackForm) {
  return !!f?.year && !!f.round && Array.isArray(f.ratings) && scale.every(r=>f.ratings.includes(r)) &&
    Array.isArray(f.courses) && f.courses.length>0 && new Set(f.courses.map(c=>c.id)).size===f.courses.length &&
    f.courses.some(c=>c.id===f.heldCommentId) && f.courses.every(c=>c.id && c.course &&
      ["Theory","Practical"].includes(c.section) && Number.isInteger(c.questionCount) && c.questionCount>0)
}

// The Worker deliberately leaves one comment blank on the remote page until confirmation.
export function matchesPreview(form:FeedbackForm, ratings:Answers, comments:Answers, preview:Preview) {
  return !!preview.review && preview.submitted===false && Array.isArray(preview.courses) &&
    preview.courses.length===form.courses.length && form.courses.every((c,i)=>{
      const row=preview.courses[i]
      const held=c.id===form.heldCommentId
      return row?.id===c.id && row.course===c.course && row.section===c.section &&
        row.questionCount===c.questionCount && row.rating===ratings[c.id] && row.held===held &&
        (held ? row.comment==="" && preview.heldDraft===comments[c.id] : row.comment===comments[c.id])
    })
}

export const messages:Record<string,string> = {
  account_required:"Course feedback requires a regular Academia account.",
  account_mismatch:"Use the SRM NetID you signed in with.",
  credentials_required:"Enter your Academia password.",
  invalid_credentials:"Check your Academia password and NetID.",
  session_expired:"The feedback form expired. Reconnect to load a fresh form.",
  academia_expired:"Your Academia session expired. Sign in to EdutechSRM again.",
  already_filled:"Academia has a saved draft. Finish it in Academia to avoid overwriting your answers.",
  already_submitted:"This round was already submitted. Check for other available rounds.",
  daily_signin_limit:"Academia’s daily sign-in limit has been reached. Try again tomorrow.",
  session_limit:"Your Academia session limit was reached. Manage your active sessions in Academia first.",
  session_reminder:"Open Academia and resolve the session reminder first.",
  captcha_required:"Complete the verification in Academia before reconnecting.",
  busy:"Too many requests to open a form. Wait a minute before trying again.",
  in_progress:"Another feedback action is in progress. Wait for it to finish.",
  invalid_size:"The feedback is too long. Shorten your comments and try again.",
  choose_one_rating_and_comment_per_row:"Choose a rating and add a comment for every subject, or select No remarks.",
  preview_mismatch:"The preview did not match your answers. Submission was blocked. Reopen the form to review it again.",
  form_changed_reopen:"The form changed. Reopen it and review your answers again.",
  confirmed_preview_required:"This review is no longer current. Reopen the form and confirm the new preview.",
  preview_incomplete_reopen:"Academia could not verify the complete form. Reopen it and check your answers.",
  already_previewed:"This form already has a preview. Reopen the form to make changes.",
  form_unavailable:"Academia could not open this form. Check availability in Academia.",
  login_or_navigation_failed:"Could not open the form. Check your sign-in in Academia.",
  check_academia_before_retry:"Submission could not be confirmed. Check Academia before trying again to avoid a duplicate.",
  service_unavailable:"Course feedback is unavailable right now. Please try again later.",
}
