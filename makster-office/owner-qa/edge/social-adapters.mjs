// Contracts only: no Meta App, credentials, permissions or connected state are created.
export class MetaAdapter {
 constructor({transport,enabled=false}){this.transport=transport;this.enabled=enabled;}
 describe(network){return{network,status:'NOT_CONNECTED',token:'NOT_CONFIGURED',permissions:network==='instagram'?['instagram_business_basic','instagram_business_content_publish']:['pages_manage_posts','pages_read_engagement'],authorizationVerified:false,execution:'OFF',mediaDelivery:'BLOCKED_PRIVATE_QA_URL_NOT_ACCESSIBLE_TO_META'};}
 async publish(command){if(!this.enabled||this.transport?.kind!=='TEST')throw Object.assign(Error('META_EXTERNAL_EXECUTION_DISABLED'),{status:403});return this.transport.publish(command);}
}
