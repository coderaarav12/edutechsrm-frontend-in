import { FacultyLink } from "./faculty-link"
import { Mail, Phone, UserRound } from "lucide-react"
import type { SRMUser } from "@/lib/srm-api"

export function AdvisorContacts({user}: {user?: SRMUser | null}) {
  const contacts = [
    { role:"Faculty advisor", name:user?.faculty_advisor_name, email:user?.faculty_advisor_email, phone:user?.faculty_advisor_phone },
    { role:"Academic advisor", name:user?.academic_advisor_name, email:user?.academic_advisor_email, phone:user?.academic_advisor_phone },
  ].filter(person=>person.name || person.email || person.phone)
  if (!contacts.length) return null
  return <div className="advisor-contacts">
    {contacts.map(({role,name,email,phone})=><div key={role}>
      <header>
        <span className="theme-mark"><UserRound size={19} aria-hidden/></span>
        <div><h3>{role}</h3>{name && <strong>{name}</strong>}</div>
      </header>
      <FacultyLink name={name} email={email}/>
      {(email || phone) && <div className="contact-actions">
        {email && <a href={"mailto:"+email}><Mail size={16}/><span>{email}</span></a>}
        {phone && <a href={"tel:"+phone}><Phone size={16}/><span>{phone}</span></a>}
      </div>}
    </div>)}
  </div>
}
