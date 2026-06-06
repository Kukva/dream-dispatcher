const LocaleSystem = (() => {
  const STORAGE_KEY = 'dd_lang';
  const LANGS = ['ru', 'en'];

  const strings = {
    ru: {
      // MainMenu
      main_title:    'DREAM DISPATCHER',
      main_subtitle: 'Диспетчер сновидений',
      main_desc:     'Каждую ночь — новые клиенты.\nКаждый сон — ответственность.',
      btn_new_game:  'НОВАЯ ИГРА',
      btn_continue:  'ПРОДОЛЖИТЬ',
      btn_achievements: 'ДОСТИЖЕНИЯ',
      btn_settings:  'НАСТРОЙКИ',
      btn_about:     'ОБ ИГРЕ',
      btn_archive:   'АРХИВ',
      main_hint:     'мышь: клик для выбора / перетащить сон на клиента',

      // Boot
      boot_loading:  'загрузка...',
      boot_done:     'готово',

      // Game HUD
      hud_night:     'НОЧЬ ${n}',
      hud_score:     'ОЧКИ: ${n}',
      hud_clients:   'ОЧЕРЕДЬ КЛИЕНТОВ',
      hud_dreams:    'СКЛАД СНОВ',
      hud_hint:      'клик по клиенту → выбрать  |  клик по сну → назначить  |  перетащить сон на клиента  |  ESC — пауза',
      client_age:    '${n} лет',
      client_vip:    'VIP',
      client_timer:  '⏱ ${n}с',
      dream_buggy:   '⚠ ГЛЮЧНЫЙ',
      dream_special: '★ ОСОБЫЙ',

      // Results
      result_excellent:   'ОТЛИЧНО',
      result_ok:          'НЕПЛОХО',
      result_fail:        'ПРОВАЛ',
      achievement_label:  '★ ДОСТИЖЕНИЕ',

      // Special control modal
      modal_protocol_title:  '⚠  ОСОБЫЙ ПРОТОКОЛ',
      modal_protocol_client: 'Клиент: ${name}',
      modal_protocol_body:   'Применение этого протокола будет зафиксировано\nв отдельном отчёте руководства.\nВы подтверждаете назначение?',
      modal_accept: '[ ПРИНЯТЬ ]',
      modal_refuse: '[ ОТКАЗАТЬСЯ ]',

      // Rina permanent removal
      rina_remove_title: 'Рина',
      rina_remove_body:  '«Три отказа. Я поняла ваши намерения.\n\nМогу убрать этот протокол из склада навсегда —\nбольше он не появится. Но этот выбор тоже\nбудет зафиксирован.»',
      rina_remove_btn:   '[ УБРАТЬ НАВСЕГДА ]',
      rina_keep_btn:     '[ ОСТАВИТЬ ]',

      // Lida label
      lida_label: '— Лида',

      // Tool phrases
      bell_empty_1:   'Всё, что знал...',
      bell_empty_2:   'Больше не скажу.',
      bell_empty_3:   'Сам думай.',
      bell_no_client: 'Выбери клиента...',
      ash_empty_1:    'Пока не хочу...',
      ash_empty_2:    'Позже это сделаю.',
      ash_empty_3:    'Ещё рано...',

      // Night Summary
      summary_title:       'НОЧЬ ${n} — ИТОГИ',
      summary_rina_s:      '«Я впечатлена. Не расслабляйся.»',
      summary_rina_a:      '«Хорошая ночь. Так держать.»',
      summary_rina_b:      '«Сойдёт. Но можно лучше.»',
      summary_rina_c:      '«Ты отвлекался.»',
      summary_rina_d:      '«Кто-то из них проснётся не таким, как лёг.»',
      summary_rina_skip_s: '«Лучших обслужил. Но очередь не опустела.»',
      summary_rina_skip_a: '«Неплохо. Только некоторые ушли ни с чем.»',
      summary_rina_skip_b: '«Время вышло раньше, чем ты успел. Работай быстрее.»',
      summary_rina_skip_c: '«Ты не справился с темпом. Они ждали.»',
      summary_rina_skip_d: '«Они просто ушли. Ты даже не заметил.»',
      summary_dasha:   '«Даша наконец-то спала спокойно. Впервые за долгое время. Ты сделал это.»',
      summary_victor:  '«Виктор уходит. Три встречи — три провала. Он больше не придёт.»',
      summary_no_penalties: '«Пять ночей без штрафов. Ты справляешься лучше предыдущего.»',
      stat_clients:    '${n} клиентов',
      stat_excellent:  '${n} отлично',
      stat_ok:         '${n} неплохо',
      stat_fail:       '${n} провал',
      stat_points:     '${n} очков',
      entry_assigned:  '${c}  →  «${d}»',
      entry_skipped:   '${c}  —  не обслужен',
      entry_perfect:   'Идеально',
      entry_decent:    'Неплохо',
      entry_best_fit:  'Подошёл бы: «${d}»',
      entry_no_fit:    'Подходящего сна не было',
      entry_should_give: 'Стоило дать: «${d}»',
      entry_no_better: 'Лучшего варианта не было',
      entry_details:   '[ подробнее ]',
      btn_next_night:  '[ СЛЕДУЮЩАЯ НОЧЬ ]',
      btn_end_shift:   '[ ЗАВЕРШИТЬ СМЕНУ ]',
      btn_to_room:     '[ В КАБИНЕТ ]',
      btn_main_menu:   '[ ГЛАВНОЕ МЕНЮ ]',
      note_header:     '— ЗАПИСКА —',
      note_found:      'М.  ·  найдено',
      popup_close_hint:  'клик или ESC для закрытия',
      popup_close_hint2: 'ESC или клик вне окна для закрытия',
      popup_assigned:    'НАЗНАЧЕНО:',
      popup_should_give: 'СТОИЛО ДАТЬ:',
      popup_could_fit:   'МОГ ПОДОЙТИ:',
      popup_no_suitable: 'ПОДХОДЯЩЕГО СНА НЕ БЫЛО',
      popup_no_data:     'Нет данных',
      unlock_notif:      '★  «${name}»',

      // Room
      room_board:    'доска',
      room_table:    'рабочий стол',
      room_night:    'НОЧЬ  ${n}',
      room_journal:  'журнал клиентов',
      room_phone:    'телефон',
      room_bell:     'начать ночь',
      room_ashtray:  'пепельница',
      room_archives: 'архив записок',
      btn_back:      '← назад',

      // Dialogue
      dlg_next:  '[ ДАЛЕЕ ]',
      dlg_start: '[ НАЧАТЬ ]',
      dlg_skip:  'пропустить',

      // Archive
      arc_title:       'АРХИВ',
      arc_progress:    'М.   ·   ${found} / ${total}',
      arc_header:      'ЗАПИСКИ ПРЕДШЕСТВЕННИКА',
      btn_arc_back:    '[ НАЗАД ]',
      arc_found_dot:   'М.',
      arc_placeholder: 'Выберите запись из списка',
      arc_not_found:   'Эта запись ещё не найдена.',
      arc_unlock_hint: 'Условие: ${hint}',

      // Pause
      pause_title:            'ПАУЗА',
      pause_resume:           'ПРОДОЛЖИТЬ',
      btn_pause_achievements: 'ДОСТИЖЕНИЯ',
      btn_pause_settings:     'НАСТРОЙКИ',
      pause_exit:             'ВЫЙТИ В МЕНЮ',
      pause_confirm:          'Прогресс ночи будет потерян.\nПродолжить?',
      btn_yes: '[ ДА ]',
      btn_no:  '[ НЕТ ]',

      // Settings
      set_title:       'НАСТРОЙКИ',
      set_font_label:  'Размер шрифта',
      set_font_hint:   'Применяется при входе в следующую игровую сцену',
      set_font_normal: 'обычный',
      set_font_large:  'крупный',
      set_anim_label:  'Анимации карточек',
      set_anim_hint:   'Выкл = мгновенные назначения (для слабых ПК)',
      set_anim_on:     'ВКЛ',
      set_anim_off:    'ВЫКЛ',
      set_fs_label:    'Полноэкранный режим',
      set_fs_on:       'ВЫЙТИ ИЗ ПОЛНОГО ЭКРАНА',
      set_fs_off:      'ПОЛНЫЙ ЭКРАН',
      btn_save:   '[ СОХРАНИТЬ ]',
      btn_cancel: '[ ОТМЕНА ]',

      // Game Over
      over_title:      'СМЕНА ЗАВЕРШЕНА',
      over_subtitle:   'досрочно',
      over_log_title:  'ЧТО ПРОИЗОШЛО ЭТОЙ НОЧЬЮ',
      over_night:      'Ночь: ${n}',
      over_score:      'Итого: ${n} очков',
      btn_restart:     '[ ЗАНОВО ]',
      btn_menu:        '[ МЕНЮ ]',
      over_no_matches: 'Ни одного матча',
      client_wants:    'Желает: ${tags}',
      client_forbidden:'Запрет: ${tags}',
      client_name_age: '${name}, ${age} лет',
      dream_buggy_label: '⚠ ГЛЮЧНЫЙ',

      // Ending
      ending_title:           'КОНЕЦ СМЕНЫ',
      ending_sub_neutral:     'БЮРО СНОВИДЕНИЙ ЗАКРЫТО',
      ending_sub_control:     'ПРОТОКОЛ ПРИНЯТ',
      ending_sub_resistance:  'ПРОТОКОЛ ОТКЛОНЁН',
      ending_night_line:      'НОЧЬ ${n}  ·  ${sub}',
      ending_stats_nights:    '${n} ночей',
      ending_stats_excellent: '${n} отличных',
      ending_stats_score:     '${n} очков',
      ending_close_neutral:   'Бюро сновидений закрыто до следующей смены.',
      ending_close_control:   'Ваши данные переданы в архив управления.',
      ending_close_resistance:'Ваш выбор сохранён. Не здесь.',
      btn_main_menu_full:     '[ ГЛАВНОЕ МЕНЮ ]',
      btn_play_again:         '[ СЫГРАТЬ СНОВА ]',
      ending_rina_neutral_S:  '«Десять ночей без единой настоящей ошибки.\nМне стоит побеспокоиться о своём месте.»',
      ending_rina_neutral_A:  '«Хорошая работа. Почти безупречно.\nЗавтра — снова.»',
      ending_rina_neutral_B:  '«Справился. Но что-то в этом городе снов\nтебя ещё не отпускает.»',
      ending_rina_neutral_C:  '«Десять ночей. Многие клиенты уйдут\nс тем, с чем пришли.»',
      ending_rina_neutral_D:  '«Ты добрался до конца.\nЭто уже что-то.»',
      ending_rina_control_S:  '«Образцово. Протокол применён верно.\nРуководство очень довольно.»',
      ending_rina_control_A:  '«Эффективность на высоте. Отчёты ушли.\nТе, кому нужно, уже знают.»',
      ending_rina_control_B:  '«Результат принят. Протокол сработал.\nМожно лучше — но направление верное.»',
      ending_rina_control_C:  '«Протокол применён. Это главное.\nОстальное — рабочие моменты.»',
      ending_rina_control_D:  '«Вы выбрали протокол. Это зафиксировано.\nОстальное — детали.»',
      ending_rina_resistance_S: '«Работа отличная. И всё же —\nкто-то там, наверху, запомнил ваши отказы.»',
      ending_rina_resistance_A: '«Хорошо. Протокол не применялся.\nНекоторые считают это достоинством.»',
      ending_rina_resistance_B: '«Справились. Три отказа —\nтри записи в другом архиве.»',
      ending_rina_resistance_C: '«Протокол пролежал нетронутым.\nЧто-то изменилось. Не здесь.»',
      ending_rina_resistance_D: '«Вы отказывались. Снова и снова.\nГде-то это зафиксировано.»',

      // About
      about_title:           'ОБ ИГРЕ',
      about_handbook:        'СПРАВОЧНИК ДИСПЕТЧЕРА',
      about_matching_header: 'МАТЧИНГ',
      about_score_header:    'ОЧКИ',
      about_dreams_header:   'ТИПЫ СНОВ',
      about_clients_header:  'КЛИЕНТЫ',
      about_penalties_header:'ШТРАФЫ',
      about_tools_header:    'ИНСТРУМЕНТЫ',
      about_tips_header:     'СОВЕТЫ',
      btn_close:             '[ ЗАКРЫТЬ ]',

      // About — section headers
      about_how_to_play_header: 'КАК ИГРАТЬ',
      about_tags_header:        'ТЕГИ',
      about_results_header:     'РЕЗУЛЬТАТЫ',
      about_penalty_timer_header: 'ШТРАФЫ И ТАЙМЕР',
      about_archive_header:     'АРХИВ ЗАПИСОК',
      about_dream_types_header: 'ТИПЫ СНОВ',
      about_special_protocol_header: 'ОСОБЫЙ ПРОТОКОЛ',
      about_ending_header:      'КОНЦОВКА',

      // About — how to play lines
      about_how_to_play_1: 'Слева — очередь клиентов, справа — склад снов.',
      about_how_to_play_2: 'Кликни на клиента, затем на подходящий сон.',
      about_how_to_play_3: 'Можно перетащить сон прямо на карточку клиента.',
      about_how_to_play_4: 'На всё — ограниченное время. Таймер не ждёт.',

      // About — tags lines
      about_tags_plus:    '+ Желаемые теги: +10 очков за каждое совпадение',
      about_tags_minus:   '− Запрещённые теги: −15 очков за каждое совпадение',
      about_tags_hint:    'Смотри теги клиента внизу экрана при его выборе.',

      // About — result labels
      about_result_excellent_label: 'ОТЛИЧНО',
      about_result_excellent_sub:   'score ≥ 20  →  +30 очков',
      about_result_ok_label:        'НЕПЛОХО',
      about_result_ok_sub:          'score > 0   →  +10 очков',
      about_result_fail_label:      'ПРОВАЛ',
      about_result_fail_sub:        'score ≤ 0   →   0 очков, штраф',

      // About — penalties lines
      about_penalty_1: '3 провала подряд — смена заканчивается досрочно.',
      about_penalty_2: 'Если таймер истёк и есть необслуженные клиенты —',
      about_penalty_3: 'тоже конец. Один провал прерывает серию штрафов.',

      // About — archive lines
      about_archive_1: 'Бюро хранит записки предыдущего диспетчера.',
      about_archive_2: 'Они выпадают после ночей или при особых событиях.',
      about_archive_3: 'Доступен в главном меню. Всего 15 записок.',

      // About — dream types
      about_dream_normal_label:  'Обычный',
      about_dream_normal_line_1: 'Стандартный матчинг по тегам. Результат',
      about_dream_normal_line_2: 'зависит от совпадений с предпочтениями клиента.',
      about_dream_buggy_label:   '⚠ ГЛЮЧНЫЙ',
      about_dream_buggy_line_1:  'Результат случайный: от −20 до +20.',
      about_dream_buggy_line_2:  'Иногда спасёт — иногда нет.',
      about_dream_special_label: '★ ОСОБЫЙ',
      about_dream_special_line_1:'Появляется после первого прохождения.',
      about_dream_special_line_2:'Всегда «Отлично» — при назначении требует подтверждения.',

      // About — special protocol lines
      about_protocol_1: 'С новой игры появляется сон «★ ОСОБЫЙ».',
      about_protocol_2: 'Он всегда даёт «Отлично», но требует подтверждения.',
      about_protocol_3: 'Три отказа подряд — Рина предложит убрать его навсегда.',
      about_protocol_4: 'Выбор влияет на концовку после 10-й ночи.',

      // About — ending lines
      about_ending_1: 'После 10 ночей — финальный отчёт с рангом D→S.',
      about_ending_2: 'Три варианта финала — зависит от твоих выборов.',

      // Achievements
      ach_locked:            'заблокировано',
      ach_unlocked_count:    '${n} / ${total} разблокировано',
      ach_click_hint:        '[ кликни ]',

      // Lang switcher
      lang_label: 'язык:'
    },

    en: {
      // MainMenu
      main_title:    'DREAM DISPATCHER',
      main_subtitle: 'Dream Dispatcher',
      main_desc:     'Every night — new clients.\nEvery dream — a responsibility.',
      btn_new_game:  'NEW GAME',
      btn_continue:  'CONTINUE',
      btn_achievements: 'ACHIEVEMENTS',
      btn_settings:  'SETTINGS',
      btn_about:     'ABOUT',
      btn_archive:   'ARCHIVE',
      main_hint:     'mouse: click to select / drag dream onto client',

      // Boot
      boot_loading:  'loading...',
      boot_done:     'done',

      // Game HUD
      hud_night:     'NIGHT ${n}',
      hud_score:     'SCORE: ${n}',
      hud_clients:   'CLIENT QUEUE',
      hud_dreams:    'DREAM STORAGE',
      hud_hint:      'click client → select  |  click dream → assign  |  drag dream onto client  |  ESC — pause',
      client_age:    '${n} y.o.',
      client_vip:    'VIP',
      client_timer:  '⏱ ${n}s',
      dream_buggy:   '⚠ GLITCHED',
      dream_special: '★ SPECIAL',

      // Results
      result_excellent:   'EXCELLENT',
      result_ok:          'DECENT',
      result_fail:        'FAIL',
      achievement_label:  '★ ACHIEVEMENT',

      // Special control modal
      modal_protocol_title:  '⚠  SPECIAL PROTOCOL',
      modal_protocol_client: 'Client: ${name}',
      modal_protocol_body:   'Applying this protocol will be logged\nin a separate management report.\nConfirm assignment?',
      modal_accept: '[ ACCEPT ]',
      modal_refuse: '[ REFUSE ]',

      // Rina permanent removal
      rina_remove_title: 'Rina',
      rina_remove_body:  '«Three refusals. I understand your intentions.\n\nI can remove this protocol from storage permanently —\nit will never appear again. But this choice\nwill also be logged.»',
      rina_remove_btn:   '[ REMOVE PERMANENTLY ]',
      rina_keep_btn:     '[ KEEP ]',

      // Lida label
      lida_label: '— Lida',

      // Tool phrases
      bell_empty_1:   'That\'s all I knew...',
      bell_empty_2:   'Nothing more to say.',
      bell_empty_3:   'Figure it out yourself.',
      bell_no_client: 'Select a client first...',
      ash_empty_1:    'Not now...',
      ash_empty_2:    'Later.',
      ash_empty_3:    'Too soon...',

      // Night Summary
      summary_title:       'NIGHT ${n} — RESULTS',
      summary_rina_s:      '«Impressive. Don\'t let your guard down.»',
      summary_rina_a:      '«Good night. Keep it up.»',
      summary_rina_b:      '«Acceptable. But you can do better.»',
      summary_rina_c:      '«You were distracted.»',
      summary_rina_d:      '«Some of them will wake up changed.»',
      summary_rina_skip_s: '«You served the best ones. But the queue isn\'t empty.»',
      summary_rina_skip_a: '«Not bad. But some left empty-handed.»',
      summary_rina_skip_b: '«Time ran out before you finished. Work faster.»',
      summary_rina_skip_c: '«You couldn\'t keep the pace. They were waiting.»',
      summary_rina_skip_d: '«They just left. You didn\'t even notice.»',
      summary_dasha:   '«Dasha finally slept peacefully. For the first time in a long while. You did that.»',
      summary_victor:  '«Victor is leaving. Three meetings — three failures. He won\'t come back.»',
      summary_no_penalties: '«Five nights without penalties. You\'re doing better than the last dispatcher.»',
      stat_clients:    '${n} clients',
      stat_excellent:  '${n} excellent',
      stat_ok:         '${n} decent',
      stat_fail:       '${n} failed',
      stat_points:     '${n} pts',
      entry_assigned:  '${c}  →  «${d}»',
      entry_skipped:   '${c}  —  unserved',
      entry_perfect:   'Perfect',
      entry_decent:    'Decent',
      entry_best_fit:  'Would have fit: «${d}»',
      entry_no_fit:    'No suitable dream',
      entry_should_give: 'Should have given: «${d}»',
      entry_no_better: 'No better option',
      entry_details:   '[ details ]',
      btn_next_night:  '[ NEXT NIGHT ]',
      btn_end_shift:   '[ END SHIFT ]',
      btn_to_room:     '[ TO THE OFFICE ]',
      btn_main_menu:   '[ MAIN MENU ]',
      note_header:     '— NOTE —',
      note_found:      'M.  ·  found',
      popup_close_hint:  'click or ESC to close',
      popup_close_hint2: 'ESC or click outside to close',
      popup_assigned:    'ASSIGNED:',
      popup_should_give: 'SHOULD HAVE GIVEN:',
      popup_could_fit:   'COULD HAVE FIT:',
      popup_no_suitable: 'NO SUITABLE DREAM',
      popup_no_data:     'No data',
      unlock_notif:      '★  «${name}»',

      // Room
      room_board:    'board',
      room_table:    'work desk',
      room_night:    'NIGHT  ${n}',
      room_journal:  'client journal',
      room_phone:    'telephone',
      room_bell:     'start night',
      room_ashtray:  'ashtray',
      room_archives: 'note archive',
      btn_back:      '← back',

      // Dialogue
      dlg_next:  '[ NEXT ]',
      dlg_start: '[ START ]',
      dlg_skip:  'skip',

      // Archive
      arc_title:       'ARCHIVE',
      arc_progress:    'M.   ·   ${found} / ${total}',
      arc_header:      'PREDECESSOR\'S NOTES',
      btn_arc_back:    '[ BACK ]',
      arc_found_dot:   'M.',
      arc_placeholder: 'Select a record from the list',
      arc_not_found:   'This record has not been found yet.',
      arc_unlock_hint: 'Condition: ${hint}',

      // Pause
      pause_title:            'PAUSE',
      pause_resume:           'RESUME',
      btn_pause_achievements: 'ACHIEVEMENTS',
      btn_pause_settings:     'SETTINGS',
      pause_exit:             'EXIT TO MENU',
      pause_confirm:          'Night progress will be lost.\nContinue?',
      btn_yes: '[ YES ]',
      btn_no:  '[ NO ]',

      // Settings
      set_title:       'SETTINGS',
      set_font_label:  'Font size',
      set_font_hint:   'Applied when entering the next scene',
      set_font_normal: 'normal',
      set_font_large:  'large',
      set_anim_label:  'Card animations',
      set_anim_hint:   'Off = instant assignments (for low-end PCs)',
      set_anim_on:     'ON',
      set_anim_off:    'OFF',
      set_fs_label:    'Fullscreen',
      set_fs_on:       'EXIT FULLSCREEN',
      set_fs_off:      'FULLSCREEN',
      btn_save:   '[ SAVE ]',
      btn_cancel: '[ CANCEL ]',

      // Game Over
      over_title:      'SHIFT ENDED',
      over_subtitle:   'early',
      over_log_title:  'WHAT HAPPENED TONIGHT',
      over_night:      'Night: ${n}',
      over_score:      'Total: ${n} pts',
      btn_restart:     '[ TRY AGAIN ]',
      btn_menu:        '[ MENU ]',
      over_no_matches: 'No matches',
      client_wants:    'Wants: ${tags}',
      client_forbidden:'Forbidden: ${tags}',
      client_name_age: '${name}, ${age} y.o.',
      dream_buggy_label: '⚠ GLITCHED',

      // Ending
      ending_title:           'END OF SHIFT',
      ending_sub_neutral:     'DREAM BUREAU CLOSED',
      ending_sub_control:     'PROTOCOL ACCEPTED',
      ending_sub_resistance:  'PROTOCOL REJECTED',
      ending_night_line:      'NIGHT ${n}  ·  ${sub}',
      ending_stats_nights:    '${n} nights',
      ending_stats_excellent: '${n} excellent',
      ending_stats_score:     '${n} pts',
      ending_close_neutral:   'The Dream Bureau is closed until the next shift.',
      ending_close_control:   'Your data has been transferred to the management archive.',
      ending_close_resistance:'Your choice is preserved. Not here.',
      btn_main_menu_full:     '[ MAIN MENU ]',
      btn_play_again:         '[ PLAY AGAIN ]',
      ending_rina_neutral_S:  '«Ten nights without a single real mistake.\nI should start worrying about my position.»',
      ending_rina_neutral_A:  '«Good work. Nearly flawless.\nTomorrow — again.»',
      ending_rina_neutral_B:  '«You managed. But something in this city of dreams\nstill hasn\'t let you go.»',
      ending_rina_neutral_C:  '«Ten nights. Many clients will leave\nwith what they came with.»',
      ending_rina_neutral_D:  '«You made it to the end.\nThat\'s something.»',
      ending_rina_control_S:  '«Exemplary. The protocol was applied correctly.\nManagement is very pleased.»',
      ending_rina_control_A:  '«Efficiency is high. Reports have been sent.\nThose who need to know already do.»',
      ending_rina_control_B:  '«Result accepted. The protocol worked.\nCould be better — but the direction is right.»',
      ending_rina_control_C:  '«The protocol was applied. That\'s what matters.\nThe rest are operational details.»',
      ending_rina_control_D:  '«You chose the protocol. It\'s on record.\nThe rest are details.»',
      ending_rina_resistance_S: '«Excellent work. And yet —\nsomeone up there has noted your refusals.»',
      ending_rina_resistance_A: '«Good. The protocol was never used.\nSome consider that a virtue.»',
      ending_rina_resistance_B: '«You managed. Three refusals —\nthree entries in another archive.»',
      ending_rina_resistance_C: '«The protocol sat untouched.\nSomething changed. Not here.»',
      ending_rina_resistance_D: '«You kept refusing. Again and again.\nSomewhere it\'s all on record.»',

      // About
      about_title:           'ABOUT',
      about_handbook:        'DISPATCHER\'S HANDBOOK',
      about_matching_header: 'MATCHING',
      about_score_header:    'SCORE',
      about_dreams_header:   'DREAM TYPES',
      about_clients_header:  'CLIENTS',
      about_penalties_header:'PENALTIES',
      about_tools_header:    'TOOLS',
      about_tips_header:     'TIPS',
      btn_close:             '[ CLOSE ]',

      // About — section headers
      about_how_to_play_header: 'HOW TO PLAY',
      about_tags_header:        'TAGS',
      about_results_header:     'RESULTS',
      about_penalty_timer_header: 'PENALTIES & TIMER',
      about_archive_header:     'NOTE ARCHIVE',
      about_dream_types_header: 'DREAM TYPES',
      about_special_protocol_header: 'SPECIAL PROTOCOL',
      about_ending_header:      'ENDING',

      // About — how to play lines
      about_how_to_play_1: 'Left — client queue, right — dream storage.',
      about_how_to_play_2: 'Click a client, then click a matching dream.',
      about_how_to_play_3: 'You can also drag a dream directly onto a client card.',
      about_how_to_play_4: 'Everything is time-limited. The timer won\'t wait.',

      // About — tags lines
      about_tags_plus:    '+ Preferred tags: +10 pts per match',
      about_tags_minus:   '− Forbidden tags: −15 pts per match',
      about_tags_hint:    'Check the client\'s tags at the bottom when selected.',

      // About — result labels
      about_result_excellent_label: 'EXCELLENT',
      about_result_excellent_sub:   'score ≥ 20  →  +30 pts',
      about_result_ok_label:        'DECENT',
      about_result_ok_sub:          'score > 0   →  +10 pts',
      about_result_fail_label:      'FAIL',
      about_result_fail_sub:        'score ≤ 0   →   0 pts, penalty',

      // About — penalties lines
      about_penalty_1: '3 fails in a row — shift ends early.',
      about_penalty_2: 'If the timer runs out with unserved clients —',
      about_penalty_3: 'that\'s also the end. One fail breaks the penalty streak.',

      // About — archive lines
      about_archive_1: 'The Bureau keeps notes from the previous dispatcher.',
      about_archive_2: 'They drop after nights or at special events.',
      about_archive_3: 'Available in the main menu. 15 notes in total.',

      // About — dream types
      about_dream_normal_label:  'Normal',
      about_dream_normal_line_1: 'Standard tag-based matching. The result',
      about_dream_normal_line_2: 'depends on how well it matches the client\'s preferences.',
      about_dream_buggy_label:   '⚠ GLITCHED',
      about_dream_buggy_line_1:  'Random result: from −20 to +20.',
      about_dream_buggy_line_2:  'Sometimes it saves you — sometimes it doesn\'t.',
      about_dream_special_label: '★ SPECIAL',
      about_dream_special_line_1:'Appears after the first playthrough.',
      about_dream_special_line_2:'Always "Excellent" — assigning it requires confirmation.',

      // About — special protocol lines
      about_protocol_1: 'A new game introduces the "★ SPECIAL" dream.',
      about_protocol_2: 'It always gives "Excellent", but requires confirmation.',
      about_protocol_3: 'Three refusals in a row — Rina will offer to remove it permanently.',
      about_protocol_4: 'Your choice affects the ending after night 10.',

      // About — ending lines
      about_ending_1: 'After 10 nights — a final report with rank D→S.',
      about_ending_2: 'Three possible endings — depends on your choices.',

      // Achievements
      ach_locked:            'locked',
      ach_unlocked_count:    '${n} / ${total} unlocked',
      ach_click_hint:        '[ click ]',

      // Lang switcher
      lang_label: 'lang:'
    },

    // ua, pl, de, ja fallback to en
    ua: null,
    pl: null,
    de: null,
    ja: null
  };

  let _lang = localStorage.getItem(STORAGE_KEY) || 'ru';

  return {
    get lang() { return _lang; },
    langs: LANGS,
    setLang(l) { _lang = l; localStorage.setItem(STORAGE_KEY, l); },
    t(key, vars) {
      const loc = strings[_lang] || strings.en;
      let s = (loc && loc[key]) ?? (strings.en && strings.en[key]) ?? (strings.ru && strings.ru[key]) ?? key;
      if (vars) Object.entries(vars).forEach(([k, v]) => { s = s.replace(new RegExp('\\$\\{' + k + '\\}', 'g'), v); });
      return s;
    }
  };
})();

const t = (k, v) => LocaleSystem.t(k, v);
