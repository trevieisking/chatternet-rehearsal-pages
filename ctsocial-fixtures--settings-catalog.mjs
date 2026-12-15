// Stable slot IDs for future controls. No actions, hrefs, credentials or storage here.
export function plannedSettings(){
  return [
    ['profile','Profile and identity',[
      ['profile-picture','Profile picture and cover','Choose, crop or remove your own pictures.'],
      ['profile-about','Bio, links and personal details','Pick what is shown and to whom, field by field.'],
      ['profile-username','Username and profile address','Change the public handle without misdirecting old links.'],
      ['profile-preview','View your profile as someone else','Check what signed-out people, members and friends can see.']
    ]],
    ['sign-in','Account and sign-in security',[
      ['account-contact','Email and recovery contact','Verify a new contact before replacing the previous one.'],
      ['account-password','Password and recovery','Use the verified sign-in provider, not a Chatternet password store.'],
      ['account-mfa','Passkeys and two-step sign-in','Set up supported methods and a recovery route.'],
      ['account-sessions','Devices and active sessions','See where you’re signed in and end a session.'],
      ['account-alerts','Security alerts','Choose how you learn about important account changes.']
    ]],
    ['privacy','Privacy, discovery and tags',[
      ['privacy-discovery','Search and suggestions','Control whether people can find or be shown your profile.'],
      ['privacy-relationships','Friends list and friend requests','Choose who sees your connections and who can send a request.'],
      ['privacy-content','Audiences for posts and past posts','Keep defaults, per-post choices and any past-post change separate.'],
      ['privacy-replies','Comments, tags and mentions','Choose who can reply or tag you and whether tags need review.'],
      ['privacy-presence','Online status and activity','Choose what others can see about when you’re active.']
    ]],
    ['safety','Safety and moderation',[
      ['safety-blocks','Blocked accounts','Sample blocks can be managed in Safety above. Permanent account blocking is planned.'],
      ['safety-mutes','Muted accounts and words','Hide items from your view without treating a mute as a block.'],
      ['safety-content','Sensitive content controls','Choose how eligible sensitive content is shown.'],
      ['safety-reports','Reports and safety help','Follow up on reports without exposing anyone else’s information.']
    ]],
    ['messages','Messages and conversations',[
      ['message-requests','Message requests','Decide who can start a conversation and what goes to Requests.'],
      ['message-receipts','Read receipts and typing indicators','Choose what other participants can see where supported.'],
      ['message-notify','Muted conversations','Sample Inbox alerts can be muted in Safety. Permanent conversation preferences are planned.'],
      ['message-archive','Archived conversations','Manage your own Inbox view without removing someone else’s copy.']
    ]],
    ['notifications','Notifications',[
      ['notify-activity','Activity categories','Basic community and Inbox alerts are already in the preview. Separate reaction, reply, tag and friend-request choices are planned.'],
      ['notify-groups','Groups and events','Choose what each group or event tells you about.'],
      ['notify-channel','In-app, push and email','In-app is in the preview. Push and email are planned; push needs device permission.'],
      ['notify-quiet','Quiet hours and summaries','Use your timezone and keep security alerts separate.']
    ]],
    ['feed','Feed, media and preferences',[
      ['feed-order','Feed order and following','Choose recent posts or followed sources without changing access.'],
      ['feed-interest','Feed interests and hidden posts','Review what you follow, snooze or hide and undo those choices.'],
      ['feed-media','Video autoplay and data use','Control automatic playback and data-saving behaviour.'],
      ['feed-sharing','Link previews and sharing','Respect post visibility before showing a preview or share action.']
    ]],
    ['accessibility','Accessibility and language',[
      ['access-appearance','Theme and contrast','Choose your own appearance without changing the site for anyone else.'],
      ['access-motion','Reduced motion','Reduce animations and respect your device preference.'],
      ['access-audio','Captions and Read Aloud','Keep media captions and reading controls easy to find.'],
      ['access-language','Language, timezone and dates','Set your reading language and local formats where supported.']
    ]],
    ['data','Data and account lifecycle',[
      ['data-activity','Your activity and saved items','Review your posts, comments and saved items in one place.'],
      ['data-export','Download your information','Export only information you are allowed to receive.'],
      ['data-consent','Cookies and optional analytics','Separate necessary storage from optional choices.'],
      ['data-connected','Connected apps','Review permissions and disconnect a service safely.'],
      ['data-deactivate','Pause your account','Explain what is hidden and what can be restored.'],
      ['data-delete','Delete your account','Keep deletion separate, with consequences and a deliberate confirmation.']
    ]],
    ['extras','Optional features',[
      ['extras-groups','Group and Events preferences','Link to member preferences, not group-owner controls.'],
      ['extras-market','Market preferences','Only relevant if Market is turned on; no checkout here.'],
      ['extras-dating','Dating preferences','Separate, opt-in profile and controls if Dating is approved.'],
      ['extras-billing','Plans and billing','Only shown as active if a paid feature has been approved and connected.']
    ]]
  ].map(([id,title,items])=>({
    id,title,items:items.map(([id,label,description])=>({id,label,description,state:'planned'}))
  }));
}

export function renderSettingsCatalog(doc){
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const catalog=make('section');
  catalog.className='card group-directory';
  catalog.setAttribute('aria-labelledby','settings-planned-title');
  catalog.append(Object.assign(make('h3','Planned settings'),{id:'settings-planned-title'}),
    make('p','Open a section to see what belongs there. These are placeholders, not controls you can change yet.'));
  for(const {id,title,items} of plannedSettings()){
    const details=make('details');
    details.id='settings-plan-'+id;
    details.append(make('summary',title+' ('+items.length+')'));
    const list=make('ul');
    for(const item of items){
      const row=make('li');
      row.id='settings-slot-'+item.id;
      row.dataset.settingState=item.state;
      row.append(make('strong',item.label),make('small','Planned'),make('p',item.description));
      list.append(row);
    }
    details.append(list);
    catalog.append(details);
  }
  return catalog;
}
