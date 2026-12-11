# Makefile for the READI FHIR IG. Run `make` or `make help` to list the targets.
# Requires: Node (npm/npx), Java 17+, and for `validate` a local copy of the HL7 validator.
# The IG sources are in ig-src/; the targets work on the generated IG igs/readi-$(V)
# (V=r4 by default, e.g. `make build V=r5`). Without make: `npm run build -- r4` (see README).

SUSHI_VERSION     ?= 3.21.0
VALIDATOR_VERSION ?= 7.0.3
V                 ?= r4
ifeq ($(V),r5)
FHIR_VERSION      ?= 5.0.0
TX_SERVER         ?= https://tx.fhir.org/r5
EXTRA_IGS         ?= hl7.fhir.uv.extensions.r5\#5.4.0
else
FHIR_VERSION      ?= 4.0.1
TX_SERVER         ?= https://dte-tx.ehealth.fgov.be/r4
EXTRA_IGS         ?= hl7.fhir.uv.xver-r5.r4\#0.1.0 hl7.fhir.uv.extensions.r4\#5.4.0
endif

IG_DIR            := igs/readi-$(V)
MV                := node scripts/multiversion

VALIDATOR_DIR := $(HOME)/validator
VALIDATOR_JAR := $(VALIDATOR_DIR)/validator_cli-$(VALIDATOR_VERSION).jar
VALIDATION_OUT := validation-output
SUSHI := npx --yes fsh-sushi@$(SUSHI_VERSION)

SAMPLE_SRC := sources/READI-sample-1.json
SAMPLE_OUT := ig-src/input/examples/Bundle-readi-sample-1-r4.r4.json

.DEFAULT_GOAL := help
.PHONY: help node_modules preprocess sushi build build-nosushi build-notx update-publisher jekyll clean clean-all \
        sample validator validate validate-demo report open serve docker-build docker-run

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

node_modules: package-lock.json
	npm ci --no-audit --no-fund
	@touch node_modules

preprocess: node_modules ## Generate igs/readi-$(V) from ig-src/
	$(MV)/preprocess.mjs $(V)

sushi: preprocess ## Compile the FSH only (output in igs/readi-$(V)/fsh-generated/)
	$(SUSHI) $(IG_DIR)

build: node_modules ## Full IG Publisher build (SUSHI + publisher)
	$(MV)/build.mjs $(V)

build-nosushi: node_modules ## IG Publisher build without re-running SUSHI
	$(MV)/build.mjs $(V) --nosushi

build-notx: node_modules ## IG Publisher build without the terminology server (offline)
	$(MV)/build.mjs $(V) --notx

update-publisher: node_modules ## Download the latest publisher.jar to ~/.fhir/tools/publisher/
	$(MV)/build.mjs $(V) --update-publisher --preprocess-only

jekyll: node_modules ## Rebuild the narrative pages only (needs a previous full build)
	$(MV)/build.mjs $(V) --jekyll

sample: ## Regenerate the R4 sample Bundle from the FEvIR source (and copy to examples/)
	python3 sources/fevir-sample-to-r4.py $(SAMPLE_SRC) $(SAMPLE_OUT)
	cp $(SAMPLE_OUT) examples/r4/Bundle-readi-sample-1-r4.json

validator: $(VALIDATOR_JAR) ## Download the pinned FHIR validator

$(VALIDATOR_JAR):
	mkdir -p $(VALIDATOR_DIR)
	curl -sSfL -o $@ https://github.com/hapifhir/org.hl7.fhir.core/releases/download/$(VALIDATOR_VERSION)/validator_cli.jar

validate: sushi $(VALIDATOR_JAR) ## Validate examples/ against the READI profiles (same as the CI workflow)
	mkdir -p $(VALIDATION_OUT)
	-java -Xmx4g -jar $(VALIDATOR_JAR) $$(find examples/$(V) -type f \( -name '*.json' -o -name '*.xml' \) | sort) \
	    -version $(FHIR_VERSION) $(foreach ig,$(EXTRA_IGS),-ig $(ig)) -ig $(IG_DIR)/fsh-generated/resources \
	    -tx $(TX_SERVER) \
	    -output $(VALIDATION_OUT)/results.json -html-output $(VALIDATION_OUT)/results.html \
	    | tee $(VALIDATION_OUT)/validator.log
	@test -s $(VALIDATION_OUT)/results.json
	python3 scripts/validation/report.py $(VALIDATION_OUT)/results.json \
	    --baseline scripts/validation/baseline-$(V).json --report $(VALIDATION_OUT)/report.md
	@cat $(VALIDATION_OUT)/report.md

DEMO_FILE ?= ig-src/input/examples/Demo_NCT01931527.json

validate-demo: sushi $(VALIDATOR_JAR) ## Validate a single file (default: DEMO_FILE=ig-src/input/examples/Demo_NCT01931527.json) against R4 + READI profiles
	mkdir -p $(VALIDATION_OUT)
	-java -Xmx4g -jar $(VALIDATOR_JAR) $(DEMO_FILE) \
	    -version $(FHIR_VERSION) $(foreach ig,$(EXTRA_IGS),-ig $(ig)) -ig $(IG_DIR)/fsh-generated/resources \
	    -tx $(TX_SERVER) \
	    -output $(VALIDATION_OUT)/demo-results.json -html-output $(VALIDATION_OUT)/demo-results.html \
	    | tee $(VALIDATION_OUT)/demo-validator.log

report: ## Re-build the validation report from the last results.json
	python3 scripts/validation/report.py $(VALIDATION_OUT)/results.json \
	    --baseline scripts/validation/baseline-$(V).json --report $(VALIDATION_OUT)/report.md
	@cat $(VALIDATION_OUT)/report.md

open: ## Open the built IG in the browser
	open $(IG_DIR)/output/index.html

serve: ## Serve igs/readi-$(V)/output/ on http://localhost:8010
	cd $(IG_DIR)/output && python3 -m http.server 8010

clean: ## Remove the build results of igs/readi-$(V) (fsh-generated, output, temp) and validation-output
	rm -rf $(IG_DIR)/fsh-generated $(IG_DIR)/output $(IG_DIR)/temp $(VALIDATION_OUT)

clean-all: clean ## Remove all generated IGs (igs/), including their input-cache
	rm -rf igs

docker-build: ## Build the validation API image (readi-fhir-validator)
	docker build -f docker/validator/Dockerfile -t readi-fhir-validator .

docker-run: ## Run the validation API on http://localhost:8002
	docker run --rm -p 8002:8000 readi-fhir-validator
