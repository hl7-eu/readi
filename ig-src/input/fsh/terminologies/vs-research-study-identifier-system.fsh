ValueSet: ResearchStudyIdentifierSystemVs
Id: research-study-identifier-system
Title: "Research Study Identifier Systems"
Description: "Identifier systems (namespaces) of the clinical-trial registries used to identify a research study."
* insert SetFmmAndStatusRule (0, draft)
* ^experimental = false
* $rfc3986#"https://clinicaltrials.gov/nctid" "ClinicalTrials.gov (NCT number)"
* $rfc3986#"https://euclinicaltrials.eu/clinicalTrialId" "CTIS - EU Clinical Trials Information System (EU CT number)"
* $rfc3986#"https://www.isrctn.com/ISRCTN" "ISRCTN registry"
* $rfc3986#"https://www.medizininformatik-initiative.de/fhir/modul-studie/sid/drks" "Deutsches Register Klinischer Studien (DRKS)"
* $rfc3986#"https://www.medizininformatik-initiative.de/fhir/modul-studie/sid/utn" "WHO Universal Trial Number (UTN)"
* $rfc3986#"https://www.medizininformatik-initiative.de/fhir/modul-studie/sid/eudract" "EudraCT"
