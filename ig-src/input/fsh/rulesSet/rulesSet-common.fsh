RuleSet: SetFmmAndStatusRule ( fmm, status )
* ^extension[http://hl7.org/fhir/StructureDefinition/structuredefinition-fmm].valueInteger = {fmm}
* ^extension[http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status].valueCode = #{status}

// READI extensions keep the same canonical URL in every FHIR version of the IG
// (http://hl7.eu/fhir/ig/readi/StructureDefinition/<id>), so instances do not change between R4 and R5.
RuleSet: ReadiExtensionUrl ( id )
* ^url = "http://hl7.eu/fhir/ig/readi/StructureDefinition/{id}"
