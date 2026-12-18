// Generated once from handoff/prototype/content.json. Edit here from now on.
import type { CaseBody, CaseSlug } from "./types";

export const caseBodies: Record<CaseSlug, CaseBody> = {
  "travel-rule": {
    "title": "Travel Rule",
    "intro": [
      "When crypto moves between two providers, the identity of the sender and the receiver has to move with it.",
      "This is how that works, why regulators ask for it, and how I built it for a licensed exchange."
    ],
    "sections": [
      {
        "id": "what-the-travel-rule-is",
        "heading": "What the Travel Rule is",
        "blocks": [
          {
            "type": "p",
            "text": "The Travel Rule says that when value moves between two regulated providers, information about the people behind it travels too. The sending provider passes on who sent the funds. The receiving provider gets who they are for."
          },
          {
            "type": "p",
            "text": "Banks have done a version of this for decades on wire transfers. In 2019 the international standard was extended to crypto. Exchanges, custodians and transfer services now owe each other the same data, machine to machine, around each transfer."
          },
          {
            "type": "p",
            "text": "In Dubai, the minimum data is plain. For the sender: a name, an account number or wallet address, and an address. For the receiver: a name and an account number or wallet address."
          },
          {
            "type": "p",
            "text": "The rule is one sentence long. The difficulty is everything around it. There is no single network that every provider uses. The data is personal. And a transfer on a blockchain does not wait for paperwork."
          },
          {
            "type": "p",
            "text": "So how do you send a stranger your client's identity, safely, to the right counterparty, every time?"
          }
        ]
      },
      {
        "id": "why-it-exists",
        "heading": "Why it exists",
        "blocks": [
          {
            "type": "p",
            "text": "The rule makes a transfer traceable after the fact. If funds turn out to be stolen or sanctioned, investigators can follow who sent them and who received them across providers, not only across wallets."
          },
          {
            "type": "p",
            "text": "It comes from the Financial Action Task Force. Its Recommendation 16 covers what must travel with a transfer, and in June 2019 it was applied to virtual asset service providers. In June 2025 the FATF revised Recommendation 16 again, with the changes due by the end of 2030."
          },
          {
            "type": "p",
            "text": "Each country then writes its own version. In Dubai it sits in VARA's Compliance and Risk Management Rulebook, rule III.G. Three parts of it shaped this project:"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "The data must be ready before the transfer. A sending provider holds the sender and receiver details before it starts any transfer above AED 3,500.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The receiver waits too. A receiving provider holds the same details before it gives its client access to the funds.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "It is checked before the licence. A provider shows VARA how it complies during licensing, including its plan for counterparties in countries where the rule is not yet law.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "p",
            "text": "The last point is what made this urgent. The Travel Rule is not something to add later. It has to work before the first client transfer."
          },
          {
            "type": "illustration",
            "src": "tr-how",
            "name": "How it works"
          }
        ]
      },
      {
        "id": "how-i-built-it",
        "heading": "How I built it",
        "blocks": [
          {
            "type": "p",
            "text": "The hard part was not the rule. It was that the Travel Rule has no single network."
          },
          {
            "type": "p",
            "text": "Some providers speak TRISA, an open peer-to-peer protocol with its own directory of verified members. Others use hosted networks run by a vendor. The counterparty chooses, not you. A provider on only one of them cannot reach half the market."
          },
          {
            "type": "p",
            "text": "So the job became a systems problem with three demands: be reachable on both, show the compliance team one picture, and never send an incomplete identity."
          },
          {
            "type": "h3",
            "id": "three-parts-that-fail-on-their-own",
            "text": "Three parts that fail on their own"
          },
          {
            "type": "p",
            "text": "I split the system into three parts, so a problem in one would not take down the others."
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "The node speaks TRISA to other providers. It sends and receives the protocol's secure envelopes, checks the other side's certificate, and logs each exchange. It holds no business rules about clients.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The identity register maps the client's wallets to verified identities, filled from onboarding. Nothing is sent without asking it first.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The bridge watches the custody platform for transfers. It decides whether a Travel Rule message is due, then routes it to the TRISA node or to the hosted network, depending on where the counterparty is.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "p",
            "text": "Every path writes to one audit log. The compliance team sees one list of transfers, whatever protocol sits underneath."
          },
          {
            "type": "illustration",
            "src": "tr-three",
            "name": "Three parts"
          },
          {
            "type": "p",
            "text": "The bridge checks the register before routing anything; both network paths end in the same audit log."
          },
          {
            "type": "illustration",
            "src": "tr-refuse",
            "name": "Refuse, not guess"
          },
          {
            "type": "h3",
            "id": "refuse-rather-than-guess",
            "text": "Refuse rather than guess"
          },
          {
            "type": "p",
            "text": "The register carries the most important rule in the design. If an identity is incomplete, the bridge does not send. It records why and holds the message until the identity is completed."
          },
          {
            "type": "p",
            "text": "Sending personal data to the wrong party, or sending it half-filled, is worse than sending nothing. A held message can be fixed. A leaked one cannot."
          },
          {
            "type": "h3",
            "id": "certificates-are-the-network",
            "text": "Certificates are the network"
          },
          {
            "type": "p",
            "text": "TRISA runs over gRPC with mutual TLS. Both sides present certificates issued through the network's directory, and each checks the other against it. A wrong, expired or misplaced certificate means nobody talks to you, and nothing tells you so."
          },
          {
            "type": "p",
            "text": "So certificates got their own lifecycle: a written renewal procedure, a reminder well before expiry, a test against the directory, and a check that the live node answers."
          },
          {
            "type": "illustration",
            "src": "tr-test",
            "name": "Test then main"
          },
          {
            "type": "h3",
            "id": "test-network-first-then-the-real-one",
            "text": "Test network first, then the real one"
          },
          {
            "type": "p",
            "text": "The directory runs two separate networks. The test network is for integration. The main network is for real exchanges, with its own certificate authority. A certificate from one never works on the other."
          },
          {
            "type": "p",
            "text": "The node went on the test network first, where the directory checks new members: a valid certificate, an endpoint that answers, and a correct Travel Rule exchange. Passing that is what certified means here. Then came the main network with production certificates, and then the hosted network path through the same bridge."
          },
          {
            "type": "h3",
            "id": "written-down-as-i-went",
            "text": "Written down as I went"
          },
          {
            "type": "p",
            "text": "I wrote the runbook while building: deployment, certificate renewal, directory re-verification, and what each alert means. The test of a runbook is whether someone who did not build the system can follow it."
          }
        ]
      },
      {
        "id": "what-to-take-from-it",
        "heading": "What to take from it",
        "blocks": [
          {
            "type": "p",
            "text": "A compliance rule often looks like a form to fill in. Built well, it is a small distributed system with personal data in flight."
          },
          {
            "type": "p",
            "text": "Three choices did most of the work. Being on both kinds of network, because the counterparty decides. Refusing to send rather than guessing, because a held message can be fixed. And treating certificates and the runbook as part of the product, because the team that runs it afterwards was not there when it was built."
          },
          {
            "type": "p",
            "text": "The result was a provider that could send and receive Travel Rule data on either network, show every exchange from one log, and renew its own certificates."
          }
        ]
      }
    ]
  },
  "kyc-kyb": {
    "title": "KYC and KYB",
    "intro": [
      "A regulated exchange has to know who each client is before anything else happens. This is how I connected a public onboarding form, an identity verification vendor and the client's own records, so one person stays one person across all of them."
    ],
    "sections": [
      {
        "id": "what-kyc-and-kyb-are",
        "heading": "What KYC and KYB are",
        "blocks": [
          {
            "type": "p",
            "text": "KYC means know your customer. Before a regulated firm serves someone, it proves who they are: an identity document, a check that a live person is holding it, and a screening against sanctions lists and lists of politically exposed people."
          },
          {
            "type": "p",
            "text": "KYB does the same for companies. It proves the company legally exists, finds out who owns and controls it, and then runs KYC on those people. A company is only as known as the humans behind it."
          },
          {
            "type": "p",
            "text": "Both leave a record. Years later, an auditor must be able to see who was checked, what was found, and who decided."
          },
          {
            "type": "illustration",
            "src": "kyc-same",
            "name": "Same person"
          },
          {
            "type": "p",
            "text": "The checks themselves are a specialist's job, and good vendors sell them. Some sell the workflow around them too. But in this firm, the pieces lived in four places. The form lives on a public website. The verification lives with the vendor. The decision lives with the compliance team. The record lives in the firm's own systems."
          },
          {
            "type": "p",
            "text": "Four places, four owners, and one person who must be the same person in all of them. So how do you carry one identity across four systems and lose nothing on the way?"
          }
        ]
      },
      {
        "id": "why-it-exists",
        "heading": "Why it exists",
        "blocks": [
          {
            "type": "p",
            "text": "Anonymous accounts are how dirty money moves. Customer due diligence closes that door: no relationship until the firm knows who it is dealing with."
          },
          {
            "type": "p",
            "text": "The standard comes from the Financial Action Task Force. Its Recommendation 10 asks a firm to identify each customer, find the beneficial owner behind a company, understand what the relationship is for, and keep watching it over time. Identity must be verified before or while the relationship starts."
          },
          {
            "type": "p",
            "text": "In Dubai, VARA writes this into its Compliance and Risk Management Rulebook, rule III.E. Three parts of it shaped this project:"
          },
          {
            "type": "illustration",
            "src": "kyc-company",
            "name": "KYB company"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "Verify before serving.",
                  "strong": true
                },
                {
                  "text": " A provider verifies the client and its ultimate beneficial owners before or while the relationship is set up, and before any transaction for someone without one.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Companies mean their owners.",
                  "strong": true
                },
                {
                  "text": " For a business client, the provider understands who owns and controls it, and who the ultimate beneficial owners are.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "No due diligence, no client.",
                  "strong": true
                },
                {
                  "text": " If due diligence cannot be completed, the provider must not open the relationship or carry out transactions. It also stays liable for checks a third party ran for it.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "p",
            "text": "The last point matters most for an integration. Using a vendor does not move the responsibility. The firm has to show which check ran, what it returned, and how that verdict reached its own records."
          }
        ]
      },
      {
        "id": "how-i-built-it",
        "heading": "How I built it",
        "blocks": [
          {
            "type": "p",
            "text": "My client did onboarding by hand, with a screening provider that was about to be switched off. The compliance team chose a verification vendor. My job was everything around it."
          },
          {
            "type": "p",
            "text": "Five constraints shaped the design:"
          },
          {
            "type": "illustration",
            "src": "kyc-three",
            "name": "Three parts"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "The website is public.",
                  "strong": true
                },
                {
                  "text": " Anything a browser can see, anyone can see. No vendor secret could live there.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "A check is not free.",
                  "strong": true
                },
                {
                  "text": " It costs money and creates a record, so it should start for a real applicant who finished a real form.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Events get lost.",
                  "strong": true
                },
                {
                  "text": " Vendors send a message when a verdict changes, and messages fail.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The decision is not mine.",
                  "strong": true
                },
                {
                  "text": " Accepted documents, what a screening hit means, who is approved: those belong to compliance.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Personal data has a lifetime.",
                  "strong": true
                },
                {
                  "text": " It is kept as long as the law requires, removed when it allows, and both must be provable.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "h3",
            "id": "three-parts-with-a-narrow-door-between-each",
            "text": "Three parts, with a narrow door between each"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "The form.",
                  "strong": true
                },
                {
                  "text": " The existing website keeps collecting the application. It saves the application first, then offers the identity step. An applicant who leaves halfway has still applied, and compliance can follow up.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The verification service.",
                  "strong": true
                },
                {
                  "text": " A small service at the edge, apart from the website, is the only thing that holds the vendor's credentials. The website vouches for a session with a short-lived signed pass. The service checks the pass, then opens a verification for that session. The browser sees a temporary ticket, never a secret.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The identifier.",
                  "strong": true
                },
                {
                  "text": " Each applicant gets one random identifier at the start, with no personal data in it. The form stores it, the verification opens under it, the verdict returns with it, and the client record is filed under it. One value traces a person across every system.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "p",
            "text": "The browser only ever talks to the service with a signed pass; the vendor's keys and verdicts never pass through the website."
          },
          {
            "type": "h3",
            "id": "listen-then-ask",
            "text": "Listen, then ask"
          },
          {
            "type": "illustration",
            "src": "kyc-listen",
            "name": "Listen, then ask"
          },
          {
            "type": "p",
            "text": "Verdicts come back by webhook. The service checks the vendor's signature before reading the message, keeps the original delivery, and only then updates the record. Because messages fail, a scheduled job also asks the vendor directly and repairs anything that drifted."
          },
          {
            "type": "p",
            "text": "Listening is the fast path. Asking is the safety net. A verdict can only be written by a signed vendor message or by that repair job, never by anything a browser sends."
          },
          {
            "type": "h3",
            "id": "the-parts-nobody-sees",
            "text": "The parts nobody sees"
          },
          {
            "type": "p",
            "text": "Erasing a person is a recorded act with its own ledger, so a later restore cannot quietly bring them back."
          },
          {
            "type": "p",
            "text": "For the compliance team: a sandbox full of fictional applicants and companies to rehearse workflows, a one-page data schema saying which field lives where, and a guide with specimen documents for bringing existing clients across by hand."
          },
          {
            "type": "h3",
            "id": "companies-next",
            "text": "Companies next"
          },
          {
            "type": "p",
            "text": "KYB was designed as the next stage: company data, ownership, questionnaires and the documents that prove a legal presence, with a migration plan for existing business clients."
          },
          {
            "type": "p",
            "text": "A written specification with numbered rules came before most of the code. No vendor secret on the website. Fail closed. Never log a secret. One change, one review. Those rules are why another engineer can take the service over."
          }
        ]
      },
      {
        "id": "what-to-take-from-it",
        "heading": "What to take from it",
        "blocks": [
          {
            "type": "p",
            "text": "Buying a verification vendor solves the check. It does not solve the integration, and the regulator holds the firm responsible for both."
          },
          {
            "type": "p",
            "text": "Three choices did most of the work. Keeping every secret off the public website, because it is the most exposed thing a firm owns. One identifier from the first field to the final record, because an auditor follows a person, not a system. And never trusting a single message, because a system that only listens will one day be wrong without knowing it."
          },
          {
            "type": "p",
            "text": "The line between engineering and compliance stays deliberate. Engineering owns the identifier and the plumbing. Compliance owns every threshold and every decision, and none of them are set in code."
          }
        ]
      }
    ]
  },
  "compliance-suite": {
    "title": "Compliance suite",
    "intro": [
      "A regulated exchange had good vendors for custody, risk scoring and the Travel Rule, and no single picture of what its clients were doing. This is how I joined them into one monitored record, and built a read-only screen over it that cannot change what it shows."
    ],
    "sections": [
      {
        "id": "what-transaction-monitoring-is",
        "heading": "What transaction monitoring is",
        "blocks": [
          {
            "type": "p",
            "text": "Onboarding proves who a client is once. Transaction monitoring keeps watching afterwards: what each client does with their assets, how risky each transfer is, and whether any of it looks wrong."
          },
          {
            "type": "p",
            "text": "In crypto, that picture comes from several places. A custody platform records the movements. A blockchain analytics vendor scores the risk of the addresses involved. The Travel Rule exchange says whether the counterparty sent who the money came from."
          },
          {
            "type": "p",
            "text": "Each vendor does its job and has its own screen. To understand one client's afternoon, someone has to open three screens and join them in their head. Meanwhile the alert queue fills with noise: tiny unsolicited transfers, the junk mail of public blockchains, each asking for the same attention as a real event."
          },
          {
            "type": "p",
            "text": "Nothing is broken. The picture simply does not exist anywhere. So how do you build one picture from three vendors, and a screen nobody can use to rewrite it?"
          }
        ]
      },
      {
        "id": "why-it-exists",
        "heading": "Why it exists",
        "blocks": [
          {
            "type": "p",
            "text": "Knowing a client on day one is not enough. Money laundering happens in what clients do later, so regulators require firms to keep watching and to report what looks suspicious."
          },
          {
            "type": "p",
            "text": "The Financial Action Task Force puts this in Recommendation 10: ongoing due diligence means checking that a client's transactions fit what the firm knows about them, including where funds come from when needed."
          },
          {
            "type": "p",
            "text": "In Dubai, VARA's Compliance and Risk Management Rulebook sets it out in rule III.F. Three parts of it shaped this project:"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "Watch continuously.",
                  "strong": true
                },
                {
                  "text": " A provider monitors its business relationships continuously, with methods suited to its activities, approved by senior management, documented and reviewed.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Report fast, to the right person.",
                  "strong": true
                },
                {
                  "text": " A suspicious transaction goes to the money laundering reporting officer immediately. That officer reports it to the UAE financial intelligence unit and answers its follow-up requests within 48 hours.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Keep watching after a report.",
                  "strong": true
                },
                {
                  "text": " Transactions already reported stay under monitoring, near real time where appropriate.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "p",
            "text": "The officer is personally responsible. Whatever their screen shows, they act on, and it can be put in front of the regulator. That raises the bar for the software: a wrong number is not a bug. It is a false statement."
          }
        ]
      },
      {
        "id": "how-i-built-it",
        "heading": "How I built it",
        "blocks": [
          {
            "type": "p",
            "text": "Two layers. A monitoring service that joins the vendors into one record, and a read-only compliance view on top of it."
          },
          {
            "type": "illustration",
            "src": "cs-sources",
            "name": "Three sources"
          },
          {
            "type": "p",
            "text": "Everything flows up to the team; the only thing the screen sends out is a logged request, never an action."
          },
          {
            "type": "p",
            "text": "Five constraints shaped both:"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "Vendors fail.",
                  "strong": true
                },
                {
                  "text": " Usually at night. A system that goes quiet when its source goes quiet is lying by omission.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Alerts are a budget.",
                  "strong": true
                },
                {
                  "text": " An officer can only read so many properly. Every false one spends attention a true one will need.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Money is not a number.",
                  "strong": true
                },
                {
                  "text": " Amounts in different assets cannot be added, rounded or passed through floating point without one day being wrong.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The trail must survive scrutiny.",
                  "strong": true
                },
                {
                  "text": " What the system shows gets acted on. Evidence matters more than speed.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The rules are not mine.",
                  "strong": true
                },
                {
                  "text": " What counts as high risk, and what gets held: compliance decides. The software applies and reports.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "illustration",
            "src": "cs-monitor",
            "name": "Monitoring service"
          },
          {
            "type": "h3",
            "id": "the-monitoring-service",
            "text": "The monitoring service"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "Intake.",
                  "strong": true
                },
                {
                  "text": " Custody events arrive by webhook and are verified and stored exactly as received before anything interprets them. Risk scores are fetched per transfer. Travel Rule states are read from the node in case study 01. Any later conclusion traces back to what a vendor actually said.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The join.",
                  "strong": true
                },
                {
                  "text": " An identity register links every wallet to a client. With it, a custody movement, its risk score and its Travel Rule state become one line about one client.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "The rules.",
                  "strong": true
                },
                {
                  "text": " The service applies the compliance team's rules and raises an alert when a line crosses one. One event, one alert, written so the first line says what happened and to whom.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Honest degradation.",
                  "strong": true
                },
                {
                  "text": " When a vendor stops answering, the service keeps the last good snapshot, marks it stale everywhere it is used, and raises one alert for the outage. It never fills a gap with a guess.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Quarantine.",
                  "strong": true
                },
                {
                  "text": " Dust and spam transfers are recognised, set aside and counted. They stay out of the alert queue and are never deleted.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "p",
            "text": "Reconciliation runs alongside: custody movements are matched against client records and the vendors' own exports, line by line, so a period closes with its differences listed, not assumed away."
          },
          {
            "type": "p",
            "text": "A vendor can score a transfer. Only the client knows whose it is. That join is why this was built, not bought."
          },
          {
            "type": "illustration",
            "src": "cs-view",
            "name": "Compliance view"
          },
          {
            "type": "h3",
            "id": "the-compliance-view",
            "text": "The compliance view"
          },
          {
            "type": "ul",
            "items": [
              [
                {
                  "text": "A thin layer.",
                  "strong": true
                },
                {
                  "text": " The screen reads from the monitoring service and owns no client data. If the two ever disagree, the service is right.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Two locks on every door.",
                  "strong": true
                },
                {
                  "text": " What a person may see follows their role, checked once to draw the screen and again on every request it makes. Hiding a button is not security; the server refuses regardless.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Intents, not actions.",
                  "strong": true
                },
                {
                  "text": " Where the team needs something done, such as a custody operation, the screen records the request, logs it, passes it to the system that owns the action, and says the plain truth: requested, pending approval. Never \"done\".",
                  "strong": false
                }
              ],
              [
                {
                  "text": "A log that only grows.",
                  "strong": true
                },
                {
                  "text": " Every entry is appended; a correction is a new entry. Each day the log is sealed with a fingerprint linked to the day before, so any later change breaks the chain and shows.",
                  "strong": false
                }
              ],
              [
                {
                  "text": "Scores with their source.",
                  "strong": true
                },
                {
                  "text": " Every risk band shows the version of the method that produced it. The screen shows scores and owns none.",
                  "strong": false
                }
              ]
            ]
          },
          {
            "type": "h3",
            "id": "designed-first",
            "text": "Designed first"
          },
          {
            "type": "p",
            "text": "I designed the view before building it: a design system in Figma with colour, type and spacing as tokens, in dark and light, and components for tables, charts and status. The code takes every value from those tokens, so the product and the design file cannot drift apart unnoticed."
          },
          {
            "type": "p",
            "text": "Some design rules came from the subject, not from taste. Missing is not zero: unavailable data shows an explicit state, never an empty panel that reads as nothing to report. Numbers never count upward, because a figure that animates is wrong for a moment. There is no sample data anywhere in the product."
          },
          {
            "type": "p",
            "text": "Every report I send on this work ends with a section headed \"not verified\", listing what I could not establish. It is never empty by default."
          },
          {
            "type": "illustration",
            "src": "cs-join",
            "name": "The join"
          }
        ]
      },
      {
        "id": "what-to-take-from-it",
        "heading": "What to take from it",
        "blocks": [
          {
            "type": "p",
            "text": "Good vendors are not a compliance picture. The picture is the join between them, and it is specific to each firm: its wallets, its clients, its rules."
          },
          {
            "type": "p",
            "text": "Three choices did most of the work. Storing what each vendor said before interpreting it, so every alert traces back to evidence. Saying \"stale\" or \"unavailable\" out loud instead of showing a calm zero. And a screen that can request but never act, over a log that can grow but never change."
          },
          {
            "type": "p",
            "text": "The line stays deliberate. Engineering owns the plumbing and the proof. Compliance owns every rule and every decision that follows an alert."
          }
        ]
      }
    ]
  },
};
