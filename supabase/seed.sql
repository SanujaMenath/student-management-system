-- ============================================================================
-- seed.sql
-- Idempotent, realistic sample data for Handahamy Educational Institute
-- (Sri Lanka). Looks up existing auth accounts by email inside a DO block and
-- never creates auth.users rows. Safe to re-run: inserts use ON CONFLICT or
-- NOT EXISTS guards, and existing rows are only enriched (not duplicated).
-- ============================================================================

DO $$
DECLARE
  v_admin_profile_id UUID;
  v_staff_profile_id UUID;
  v_parent_profile_id UUID;
  v_staff2_profile_id UUID;
  v_staff3_profile_id UUID;
  v_staff4_profile_id UUID;

  v_parent_id UUID;

  v_class_bright BIGINT;
  v_class_explorers BIGINT;
  v_class_scholars BIGINT;

  v_student_aarav UUID;
  v_student_senuli UUID;
  v_student_kavith UUID;
  v_student_thisal UUID;
  v_student_nethmi UUID;
  v_student_dinuth UUID;
  v_student_oneli UUID;
  v_student_methuli UUID;
  v_student_yuvin UUID;
  v_student_ananya UUID;

  v_uploader_id UUID;

  v_fs_bright BIGINT;
  v_fs_explorers BIGINT;
  v_fs_scholars BIGINT;
  v_fs_activity BIGINT;

  v_inv_aarav UUID;
  v_inv_senuli UUID;
  v_inv_nethmi UUID;
  v_inv_dinuth UUID;
  v_inv_methuli UUID;
  v_inv_activity UUID;

  v_album_little_artists UUID;
  v_album_sports_day UUID;
BEGIN
  -- --------------------------------------------------------------------------
  -- 0. Backfill profiles for known demo auth accounts if they exist
  -- --------------------------------------------------------------------------
  INSERT INTO public.profiles (id, email, full_name, role)
  SELECT
    u.id,
    u.email,
    COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
    'admin'::public.user_role
  FROM auth.users u
  WHERE lower(u.email) = 'admin@handahamy.edu.lk'
  ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, email, full_name, role)
  SELECT
    u.id,
    u.email,
    COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
    'staff'::public.user_role
  FROM auth.users u
  WHERE lower(u.email) = 'staff@handahamy.edu.lk'
  ON CONFLICT DO NOTHING;

  INSERT INTO public.profiles (id, email, full_name, role)
  SELECT
    u.id,
    u.email,
    COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
    'parent'::public.user_role
  FROM auth.users u
  WHERE lower(u.email) = 'parent@handahamy.edu.lk'
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_admin_profile_id
  FROM public.profiles
  WHERE lower(email) = 'admin@handahamy.edu.lk'
  LIMIT 1;

  SELECT id INTO v_staff_profile_id
  FROM public.profiles
  WHERE lower(email) = 'staff@handahamy.edu.lk'
  LIMIT 1;

  SELECT id INTO v_parent_profile_id
  FROM public.profiles
  WHERE lower(email) = 'parent@handahamy.edu.lk'
  LIMIT 1;

  v_parent_id := v_parent_profile_id;

  -- Optional links for other staff auth accounts if present; otherwise the
  -- staff directory rows are still inserted with profile_id NULL.
  SELECT id INTO v_staff2_profile_id
  FROM public.profiles
  WHERE lower(email) IN ('nimali@handahamy.edu.lk', 'nimali.fernando@handahamy.edu.lk')
  LIMIT 1;

  SELECT id INTO v_staff3_profile_id
  FROM public.profiles
  WHERE lower(email) IN ('kasun@handahamy.edu.lk', 'kasun.jayawardena@handahamy.edu.lk')
  LIMIT 1;

  SELECT id INTO v_staff4_profile_id
  FROM public.profiles
  WHERE lower(email) IN ('ayesha@handahamy.edu.lk', 'ayesha.silva@handahamy.edu.lk')
  LIMIT 1;

  -- --------------------------------------------------------------------------
  -- 1. Staff directory (4 realistic Sri Lankan staff members)
  -- --------------------------------------------------------------------------
  INSERT INTO public.staff (
    id, full_name, role, assigned_class, contact, status, profile_id
  )
  VALUES
    (
      'STF-001',
      'Dilani Perera',
      'Lead Teacher',
      'Bright Beginners',
      '+94 77 123 4567',
      'Active'::public.staff_status,
      v_staff_profile_id
    ),
    (
      'STF-002',
      'Nimali Fernando',
      'Lead Teacher',
      'Little Explorers',
      '+94 71 456 7890',
      'Active'::public.staff_status,
      v_staff2_profile_id
    ),
    (
      'STF-003',
      'Kasun Jayawardena',
      'Music & Activity Instructor',
      'All Classes',
      '+94 76 234 5678',
      'Active'::public.staff_status,
      v_staff3_profile_id
    ),
    (
      'STF-004',
      'Ayesha Silva',
      'Nursery Assistant',
      'Tiny Scholars',
      '+94 70 345 6789',
      'Active'::public.staff_status,
      v_staff4_profile_id
    )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    assigned_class = EXCLUDED.assigned_class,
    contact = EXCLUDED.contact,
    status = EXCLUDED.status,
    profile_id = COALESCE(public.staff.profile_id, EXCLUDED.profile_id),
    updated_at = now();

  -- --------------------------------------------------------------------------
  -- 2. Classes (3 classrooms, each assigned to a staff member)
  -- --------------------------------------------------------------------------
  SELECT id INTO v_class_bright
  FROM public.classes
  WHERE name = 'Bright Beginners'
  ORDER BY id
  LIMIT 1;

  IF v_class_bright IS NULL THEN
    INSERT INTO public.classes (
      name, room_number, capacity, age_group, schedule, teacher_id
    )
    VALUES (
      'Bright Beginners', 'Room 1', 18, '3-4 years', '8:00 AM – 12:00 PM', 'STF-001'
    )
    RETURNING id INTO v_class_bright;
  ELSE
    UPDATE public.classes
    SET
      room_number = COALESCE(room_number, 'Room 1'),
      capacity = COALESCE(capacity, 18),
      age_group = COALESCE(age_group, '3-4 years'),
      schedule = COALESCE(schedule, '8:00 AM – 12:00 PM'),
      teacher_id = COALESCE(teacher_id, 'STF-001'),
      updated_at = now()
    WHERE id = v_class_bright;
  END IF;

  SELECT id INTO v_class_explorers
  FROM public.classes
  WHERE name = 'Little Explorers'
  ORDER BY id
  LIMIT 1;

  IF v_class_explorers IS NULL THEN
    INSERT INTO public.classes (
      name, room_number, capacity, age_group, schedule, teacher_id
    )
    VALUES (
      'Little Explorers', 'Room 2', 20, '4-5 years', '8:00 AM – 1:00 PM', 'STF-002'
    )
    RETURNING id INTO v_class_explorers;
  ELSE
    UPDATE public.classes
    SET
      room_number = COALESCE(room_number, 'Room 2'),
      capacity = COALESCE(capacity, 20),
      age_group = COALESCE(age_group, '4-5 years'),
      schedule = COALESCE(schedule, '8:00 AM – 1:00 PM'),
      teacher_id = COALESCE(teacher_id, 'STF-002'),
      updated_at = now()
    WHERE id = v_class_explorers;
  END IF;

  SELECT id INTO v_class_scholars
  FROM public.classes
  WHERE name = 'Tiny Scholars'
  ORDER BY id
  LIMIT 1;

  IF v_class_scholars IS NULL THEN
    INSERT INTO public.classes (
      name, room_number, capacity, age_group, schedule, teacher_id
    )
    VALUES (
      'Tiny Scholars', 'Room 3', 20, '5-6 years', '8:00 AM – 1:30 PM', 'STF-004'
    )
    RETURNING id INTO v_class_scholars;
  ELSE
    UPDATE public.classes
    SET
      room_number = COALESCE(room_number, 'Room 3'),
      capacity = COALESCE(capacity, 20),
      age_group = COALESCE(age_group, '5-6 years'),
      schedule = COALESCE(schedule, '8:00 AM – 1:30 PM'),
      teacher_id = COALESCE(teacher_id, 'STF-004'),
      updated_at = now()
    WHERE id = v_class_scholars;
  END IF;

  -- --------------------------------------------------------------------------
  -- 3. Students (10 realistic Sri Lankan children across the 3 classes)
  -- --------------------------------------------------------------------------

  -- Aarav Perera stays linked to parent@handahamy.edu.lk
  INSERT INTO public.students (
    admission_number,
    first_name,
    last_name,
    date_of_birth,
    gender,
    blood_group,
    allergies,
    emergency_contact,
    class_id,
    parent_id,
    status
  )
  VALUES (
    'HDH-2026-001',
    'Aarav',
    'Perera',
    DATE '2021-04-12',
    'Male',
    'O+',
    'None',
    COALESCE(
      (SELECT NULLIF(btrim(p.phone), '') FROM public.profiles p WHERE p.id = v_parent_id LIMIT 1),
      '+94 77 123 4567'
    ),
    v_class_bright,
    v_parent_id,
    'Active'
  )
  ON CONFLICT (admission_number) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    class_id = COALESCE(public.students.class_id, EXCLUDED.class_id),
    parent_id = COALESCE(public.students.parent_id, EXCLUDED.parent_id),
    updated_at = now();

  INSERT INTO public.students (
    admission_number,
    first_name,
    last_name,
    date_of_birth,
    gender,
    blood_group,
    allergies,
    emergency_contact,
    class_id,
    parent_id,
    status
  )
  VALUES
    (
      'HDH-2026-002', 'Senuli', 'Fernando', DATE '2021-06-03', 'Female', 'A+',
      'Mild lactose intolerance',
      '+94 71 234 5678', v_class_bright, NULL, 'Active'
    ),
    (
      'HDH-2026-003', 'Kavith', 'Nanayakkara', DATE '2021-08-19', 'Male', 'B+',
      'None',
      '+94 77 345 6789', v_class_bright, NULL, 'Active'
    ),
    (
      'HDH-2026-004', 'Thisal', 'Gunawardena', DATE '2021-02-25', 'Male', 'O-',
      'Dust and pollen sensitivity',
      '+94 76 456 7890', v_class_bright, NULL, 'Active'
    ),
    (
      'HDH-2026-005', 'Nethmi', 'Jayawardena', DATE '2020-11-14', 'Female', 'AB+',
      'Peanut allergy – EpiPen kept in office',
      '+94 71 567 8901', v_class_explorers, NULL, 'Active'
    ),
    (
      'HDH-2026-006', 'Dinuth', 'Wickramasinghe', DATE '2020-09-08', 'Male', 'O+',
      'None',
      '+94 77 678 9012', v_class_explorers, NULL, 'Active'
    ),
    (
      'HDH-2026-007', 'Oneli', 'Rajapaksha', DATE '2020-12-30', 'Female', 'A-',
      'Egg allergy',
      '+94 76 789 0123', v_class_explorers, NULL, 'Active'
    ),
    (
      'HDH-2026-008', 'Methuli', 'Bandara', DATE '2019-05-21', 'Female', 'B+',
      'None',
      '+94 71 890 1234', v_class_scholars, NULL, 'Active'
    ),
    (
      'HDH-2026-009', 'Yuvin', 'Karunaratne', DATE '2019-08-12', 'Male', 'O+',
      'Asthma – inhaler with parents',
      '+94 77 901 2345', v_class_scholars, NULL, 'Active'
    ),
    (
      'HDH-2026-010', 'Ananya', 'Sivakumar', DATE '2019-10-04', 'Female', 'A+',
      'Seasonal allergic rhinitis',
      '+94 76 012 3456', v_class_scholars, NULL, 'Active'
    )
  ON CONFLICT (admission_number) DO NOTHING;

  SELECT id INTO v_student_aarav FROM public.students WHERE admission_number = 'HDH-2026-001' LIMIT 1;
  SELECT id INTO v_student_senuli FROM public.students WHERE admission_number = 'HDH-2026-002' LIMIT 1;
  SELECT id INTO v_student_kavith FROM public.students WHERE admission_number = 'HDH-2026-003' LIMIT 1;
  SELECT id INTO v_student_thisal FROM public.students WHERE admission_number = 'HDH-2026-004' LIMIT 1;
  SELECT id INTO v_student_nethmi FROM public.students WHERE admission_number = 'HDH-2026-005' LIMIT 1;
  SELECT id INTO v_student_dinuth FROM public.students WHERE admission_number = 'HDH-2026-006' LIMIT 1;
  SELECT id INTO v_student_oneli FROM public.students WHERE admission_number = 'HDH-2026-007' LIMIT 1;
  SELECT id INTO v_student_methuli FROM public.students WHERE admission_number = 'HDH-2026-008' LIMIT 1;
  SELECT id INTO v_student_yuvin FROM public.students WHERE admission_number = 'HDH-2026-009' LIMIT 1;
  SELECT id INTO v_student_ananya FROM public.students WHERE admission_number = 'HDH-2026-010' LIMIT 1;

  -- --------------------------------------------------------------------------
  -- 4. Announcements (general + class-specific, urgent/info, plus a scheduled
  --    draft represented with a future published_at because the schema has no
  --    separate is_published column)
  -- --------------------------------------------------------------------------
  INSERT INTO public.announcements (
    id, title, category, content, target_class, published_by, published_at, is_important
  )
  VALUES
    (
      'ANN-101',
      'Welcome to the New Term',
      'General',
      'Welcome back to Handahamy Educational Institute. Please ensure your child brings a labelled water bottle and a spare set of clothes in their school bag.',
      'All Classes',
      'Administration',
      now() - INTERVAL '1 day',
      true
    ),
    (
      'ANN-102',
      'Little Artists Day Materials',
      'Event Reminder',
      'Please send your child with an apron and a small water bottle for Little Artists Day activities in the Activity Hall.',
      'Bright Beginners',
      'Administration',
      now() - INTERVAL '3 days',
      false
    ),
    (
      'ANN-103',
      'Uniform and Nut-Free Snack Reminder',
      'Urgent',
      'Please label all uniforms, shoes and water bottles clearly. Our classrooms are nut-free zones — kindly pack peanut-free snacks for your child.',
      'All Classes',
      'Administration',
      now() - INTERVAL '2 days',
      true
    ),
    (
      'ANN-104',
      'Parent-Teacher Meeting Schedule',
      'Academic',
      'Term 1 parent-teacher meetings will be held at the Main Classroom Block. Your class teacher will share individual time slots via the parent portal.',
      'All Classes',
      'Administration',
      now() - INTERVAL '4 days',
      false
    ),
    (
      'ANN-105',
      'Health Advisory: Hand Hygiene',
      'Health & Safety',
      'A mild seasonal cold is circulating in the community. Please encourage handwashing at home and keep your child at home if they have a fever.',
      'Little Explorers',
      'Administration',
      now() - INTERVAL '5 days',
      true
    ),
    (
      'ANN-106',
      'End-of-Term Concert Rehearsals',
      'Event Reminder',
      'Rehearsals for the Term End Concert begin next week. Children in Tiny Scholars should wear comfortable clothes and bring their singing folders.',
      'Tiny Scholars',
      'Administration',
      now() + INTERVAL '5 days',
      false
    )
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    category = EXCLUDED.category,
    content = EXCLUDED.content,
    target_class = EXCLUDED.target_class,
    published_by = EXCLUDED.published_by,
    published_at = EXCLUDED.published_at,
    is_important = EXCLUDED.is_important,
    updated_at = now();

  -- --------------------------------------------------------------------------
  -- 5. Events (upcoming + past nursery events)
  -- --------------------------------------------------------------------------
  INSERT INTO public.events (
    id, title, event_date, event_time, location, status, description
  )
  VALUES
    (
      'EVT-201',
      'Sports Day',
      CURRENT_DATE + 14,
      '8:30 AM',
      'Handahamy Community Grounds',
      'Scheduled'::public.event_status,
      'Our annual Sports Day with fun races, relay games and a parents’ race. Children should wear house-colour T-shirts and trainers.'
    ),
    (
      'EVT-202',
      'Parent-Teacher Meeting',
      CURRENT_DATE + 7,
      '9:00 AM',
      'Main Classroom Block',
      'Parents notified'::public.event_status,
      'Individual parent-teacher meetings to discuss your child’s progress in Term 1. Please arrive five minutes before your time slot.'
    ),
    (
      'EVT-203',
      'Art Exhibition',
      CURRENT_DATE + 21,
      '10:00 AM',
      'Activity Hall',
      'Planning'::public.event_status,
      'A showcase of paintings, clay work and craft creations from all three classes. Families are warmly invited to visit.'
    ),
    (
      'EVT-204',
      'Sing-Along Morning',
      CURRENT_DATE - 10,
      '9:00 AM',
      'Music Room',
      'Parents notified'::public.event_status,
      'A musical morning of Sinhala, Tamil and English nursery rhymes performed by our little learners.'
    ),
    (
      'EVT-205',
      'Term End Concert',
      CURRENT_DATE + 35,
      '5:00 PM',
      'Main Auditorium',
      'Scheduled'::public.event_status,
      'Our Term End Concert featuring songs, dances and a short drama by the children. Doors open at 4:30 PM.'
    )
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    event_date = EXCLUDED.event_date,
    event_time = EXCLUDED.event_time,
    location = EXCLUDED.location,
    status = EXCLUDED.status,
    description = EXCLUDED.description,
    updated_at = now();

  -- --------------------------------------------------------------------------
  -- 6. Event notifications (public.notifications / event_notifications view)
  -- --------------------------------------------------------------------------
  IF v_parent_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, is_read, link, created_at)
    SELECT
      v_parent_id,
      'Event: Parent-Teacher Meeting',
      'The Parent-Teacher Meeting is coming up at the Main Classroom Block. Please check the events page for details.',
      'announcement',
      false,
      '/parent/events',
      now() - INTERVAL '1 day'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_parent_id
        AND n.title = 'Event: Parent-Teacher Meeting'
        AND n.link = '/parent/events'
    );

    INSERT INTO public.notifications (user_id, title, message, type, is_read, link, created_at)
    SELECT
      v_parent_id,
      'Event: Sports Day',
      'Sports Day is coming soon at Handahamy Community Grounds. Children should wear house-colour T-shirts and trainers.',
      'announcement',
      false,
      '/parent/events',
      now() - INTERVAL '2 days'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_parent_id
        AND n.title = 'Event: Sports Day'
        AND n.link = '/parent/events'
    );

    INSERT INTO public.notifications (user_id, title, message, type, is_read, link, created_at)
    SELECT
      v_parent_id,
      'Event: Sing-Along Morning',
      'Thank you for joining our Sing-Along Morning in the Music Room. Photos will be shared soon.',
      'info',
      true,
      '/parent/events',
      now() - INTERVAL '10 days'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_parent_id
        AND n.title = 'Event: Sing-Along Morning'
        AND n.link = '/parent/events'
    );

    INSERT INTO public.notifications (user_id, title, message, type, is_read, link, created_at)
    SELECT
      v_parent_id,
      'Event: Term End Concert',
      'The Term End Concert will be held in the Main Auditorium. Doors open at 4:30 PM — we look forward to seeing you there!',
      'announcement',
      false,
      '/parent/events',
      now() - INTERVAL '3 days'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_parent_id
        AND n.title = 'Event: Term End Concert'
        AND n.link = '/parent/events'
    );
  END IF;

  IF v_staff_profile_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, is_read, link, created_at)
    SELECT
      v_staff_profile_id,
      'Staff notice: Parent-Teacher Meeting Schedule',
      'Please review the Term 1 Parent-Teacher Meeting schedule and share individual time slots with parents.',
      'announcement',
      false,
      '/staff/communication',
      now() - INTERVAL '1 day'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_staff_profile_id
        AND n.title = 'Staff notice: Parent-Teacher Meeting Schedule'
        AND n.link = '/staff/communication'
    );

    INSERT INTO public.notifications (user_id, title, message, type, is_read, link, created_at)
    SELECT
      v_staff_profile_id,
      'Event reminder: Sports Day',
      'Sports Day is scheduled at Handahamy Community Grounds. Please review the class rota and equipment list.',
      'info',
      false,
      '/staff/schedule',
      now() - INTERVAL '2 days'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_staff_profile_id
        AND n.title = 'Event reminder: Sports Day'
        AND n.link = '/staff/schedule'
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- 7. Learning materials (8 resources spread across the 3 classes)
  --    storage_path must follow classes/<class_id>/<uploader_profile_id>/<file>
  -- --------------------------------------------------------------------------
  v_uploader_id := COALESCE(v_staff_profile_id, v_admin_profile_id);

  IF v_uploader_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_bright AND title = 'Term 1 Newsletter'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Term 1 Newsletter',
        'Welcome newsletter and term overview for Bright Beginners families.',
        'General',
        v_class_bright,
        format('classes/%s/%s/%s.pdf', v_class_bright, v_uploader_id, gen_random_uuid()),
        'Term 1 Newsletter.pdf',
        245760,
        'PDF',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_bright AND title = 'Alphabet & Phonics Tracing Pack'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Alphabet & Phonics Tracing Pack',
        'Printable letter tracing worksheets with Sinhala and English letter sounds.',
        'Language & Literacy',
        v_class_bright,
        format('classes/%s/%s/%s.pdf', v_class_bright, v_uploader_id, gen_random_uuid()),
        'Alphabet & Phonics Tracing Pack.pdf',
        524288,
        'PDF',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_bright AND title = 'Numbers 1-10 Activity Guide'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Numbers 1-10 Activity Guide',
        'Hands-on counting games and number recognition activities for use at home.',
        'Numeracy',
        v_class_bright,
        format('classes/%s/%s/%s.pdf', v_class_bright, v_uploader_id, gen_random_uuid()),
        'Numbers 1-10 Activity Guide.pdf',
        384000,
        'PDF',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_explorers AND title = 'Term 1 Newsletter - Little Explorers'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Term 1 Newsletter - Little Explorers',
        'Term overview, classroom routines and upcoming themes for Little Explorers.',
        'General',
        v_class_explorers,
        format('classes/%s/%s/%s.pdf', v_class_explorers, v_uploader_id, gen_random_uuid()),
        'Term 1 Newsletter - Little Explorers.pdf',
        286720,
        'PDF',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_explorers AND title = 'My Five Senses Worksheet Pack'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'My Five Senses Worksheet Pack',
        'Colouring and matching worksheets exploring sight, sound, smell, taste and touch.',
        'Science & Discovery',
        v_class_explorers,
        format('classes/%s/%s/%s.pdf', v_class_explorers, v_uploader_id, gen_random_uuid()),
        'My Five Senses Worksheet Pack.pdf',
        640000,
        'PDF',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_explorers AND title = 'Good Habits Rhyme Video'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Good Habits Rhyme Video',
        'A short sing-along video teaching handwashing, sharing and tidying-up habits.',
        'Personal, Social & Emotional',
        v_class_explorers,
        format('classes/%s/%s/%s.mp4', v_class_explorers, v_uploader_id, gen_random_uuid()),
        'Good Habits Rhyme Video.mp4',
        5242880,
        'Video',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_scholars AND title = 'Handwriting Practice Booklet'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Handwriting Practice Booklet',
        'Guided handwriting practice for pre-school learners preparing for Grade 1.',
        'Language & Literacy',
        v_class_scholars,
        format('classes/%s/%s/%s.pdf', v_class_scholars, v_uploader_id, gen_random_uuid()),
        'Handwriting Practice Booklet.pdf',
        720896,
        'PDF',
        v_uploader_id
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.learning_materials
      WHERE class_id = v_class_scholars AND title = 'Sri Lankan Animals Flashcards'
    ) THEN
      INSERT INTO public.learning_materials (
        title, description, subject, class_id, storage_path,
        file_name, file_size, file_type, uploaded_by
      )
      VALUES (
        'Sri Lankan Animals Flashcards',
        'Colourful flashcards featuring elephants, peacocks, leopards and other local wildlife.',
        'General Awareness',
        v_class_scholars,
        format('classes/%s/%s/%s.jpg', v_class_scholars, v_uploader_id, gen_random_uuid()),
        'Sri Lankan Animals Flashcards.jpg',
        1048576,
        'Image',
        v_uploader_id
      );
    END IF;
  END IF;

  -- --------------------------------------------------------------------------
  -- 8. Finance: fee structures in LKR (Rs.) + invoices and payments covering
  --    paid, pending and overdue states
  -- --------------------------------------------------------------------------
  IF NOT EXISTS (
    SELECT 1 FROM public.fee_structures
    WHERE name = 'Term 1 Tuition - Bright Beginners'
      AND term = 'Term 1'
      AND billing_month = 'January 2027'
  ) THEN
    INSERT INTO public.fee_structures (
      name, class_id, term, billing_month, amount, due_date, description, is_active
    )
    VALUES (
      'Term 1 Tuition - Bright Beginners',
      v_class_bright,
      'Term 1',
      'January 2027',
      15000.00,
      CURRENT_DATE + 10,
      'Monthly tuition for Bright Beginners including learning materials.',
      true
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.fee_structures
    WHERE name = 'Term 1 Tuition - Little Explorers'
      AND term = 'Term 1'
      AND billing_month = 'January 2027'
  ) THEN
    INSERT INTO public.fee_structures (
      name, class_id, term, billing_month, amount, due_date, description, is_active
    )
    VALUES (
      'Term 1 Tuition - Little Explorers',
      v_class_explorers,
      'Term 1',
      'January 2027',
      18500.00,
      CURRENT_DATE + 10,
      'Monthly tuition for Little Explorers including learning materials and activity sessions.',
      true
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.fee_structures
    WHERE name = 'Term 1 Tuition - Tiny Scholars'
      AND term = 'Term 1'
      AND billing_month = 'January 2027'
  ) THEN
    INSERT INTO public.fee_structures (
      name, class_id, term, billing_month, amount, due_date, description, is_active
    )
    VALUES (
      'Term 1 Tuition - Tiny Scholars',
      v_class_scholars,
      'Term 1',
      'January 2027',
      15000.00,
      CURRENT_DATE + 10,
      'Monthly tuition for Tiny Scholars with school-readiness activities.',
      true
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.fee_structures
    WHERE name = 'Art & Craft Activity Fee - Term 1'
      AND term = 'Term 1'
      AND billing_month = 'January 2027'
  ) THEN
    INSERT INTO public.fee_structures (
      name, class_id, term, billing_month, amount, due_date, description, is_active
    )
    VALUES (
      'Art & Craft Activity Fee - Term 1',
      NULL,
      'Term 1',
      'January 2027',
      2500.00,
      CURRENT_DATE + 14,
      'Optional Art & Craft Activity Fee covering paints, clay and craft supplies.',
      true
    );
  END IF;

  SELECT id INTO v_fs_bright
  FROM public.fee_structures
  WHERE name = 'Term 1 Tuition - Bright Beginners'
    AND term = 'Term 1'
    AND billing_month = 'January 2027'
  ORDER BY id
  LIMIT 1;

  SELECT id INTO v_fs_explorers
  FROM public.fee_structures
  WHERE name = 'Term 1 Tuition - Little Explorers'
    AND term = 'Term 1'
    AND billing_month = 'January 2027'
  ORDER BY id
  LIMIT 1;

  SELECT id INTO v_fs_scholars
  FROM public.fee_structures
  WHERE name = 'Term 1 Tuition - Tiny Scholars'
    AND term = 'Term 1'
    AND billing_month = 'January 2027'
  ORDER BY id
  LIMIT 1;

  SELECT id INTO v_fs_activity
  FROM public.fee_structures
  WHERE name = 'Art & Craft Activity Fee - Term 1'
    AND term = 'Term 1'
    AND billing_month = 'January 2027'
  ORDER BY id
  LIMIT 1;

  -- Pending invoice for Aarav Perera (parent portal / public payment portal)
  INSERT INTO public.fee_invoices (
    invoice_number, student_id, fee_structure_id, term, billing_month,
    amount, amount_paid, due_date, status, notes
  )
  VALUES (
    'INV-2026-1001',
    v_student_aarav,
    v_fs_bright,
    'Term 1',
    'January 2027',
    15000.00,
    0.00,
    CURRENT_DATE + 14,
    'pending',
    'Seed pending invoice for parent portal and payment testing.'
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  -- Overdue pending invoice
  INSERT INTO public.fee_invoices (
    invoice_number, student_id, fee_structure_id, term, billing_month,
    amount, amount_paid, due_date, status, notes
  )
  VALUES (
    'INV-2026-1002',
    v_student_senuli,
    v_fs_bright,
    'Term 1',
    'January 2027',
    15000.00,
    0.00,
    CURRENT_DATE - 5,
    'pending',
    'Overdue: Term 1 tuition for Bright Beginners.'
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  -- Paid invoice (bank transfer)
  INSERT INTO public.fee_invoices (
    invoice_number, student_id, fee_structure_id, term, billing_month,
    amount, amount_paid, due_date, status, payment_method, reference_no,
    receipt_number, paid_at, notes
  )
  VALUES (
    'INV-2026-1003',
    v_student_nethmi,
    v_fs_explorers,
    'Term 1',
    'January 2027',
    18500.00,
    18500.00,
    CURRENT_DATE - 10,
    'paid',
    'bank_transfer',
    'BANK-20261220-001',
    'RCP-20261220-A10003',
    now() - INTERVAL '8 days',
    'Term 1 tuition settled via bank transfer.'
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  -- Paid invoice (cash)
  INSERT INTO public.fee_invoices (
    invoice_number, student_id, fee_structure_id, term, billing_month,
    amount, amount_paid, due_date, status, payment_method, reference_no,
    receipt_number, paid_at, notes
  )
  VALUES (
    'INV-2026-1004',
    v_student_dinuth,
    v_fs_explorers,
    'Term 1',
    'January 2027',
    18500.00,
    18500.00,
    CURRENT_DATE - 3,
    'paid',
    'cash',
    'CASH-20261227-004',
    'RCP-20261227-A10004',
    now() - INTERVAL '3 days',
    'Term 1 tuition paid in cash at the office.'
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  -- Pending invoice for Tiny Scholars
  INSERT INTO public.fee_invoices (
    invoice_number, student_id, fee_structure_id, term, billing_month,
    amount, amount_paid, due_date, status, notes
  )
  VALUES (
    'INV-2026-1005',
    v_student_methuli,
    v_fs_scholars,
    'Term 1',
    'January 2027',
    15000.00,
    0.00,
    CURRENT_DATE + 7,
    'pending',
    'Term 1 tuition for Tiny Scholars.'
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  -- Paid activity fee invoice (card)
  INSERT INTO public.fee_invoices (
    invoice_number, student_id, fee_structure_id, term, billing_month,
    amount, amount_paid, due_date, status, payment_method, reference_no,
    receipt_number, paid_at, notes
  )
  VALUES (
    'INV-2026-1006',
    v_student_aarav,
    v_fs_activity,
    'Term 1',
    'January 2027',
    2500.00,
    2500.00,
    CURRENT_DATE - 2,
    'paid',
    'card',
    'CH-ACT-2026-001',
    'RCP-20261229-A10006',
    now() - INTERVAL '2 days',
    'Art & Craft Activity Fee settled by card.'
  )
  ON CONFLICT (invoice_number) DO NOTHING;

  SELECT id INTO v_inv_aarav FROM public.fee_invoices WHERE invoice_number = 'INV-2026-1001' LIMIT 1;
  SELECT id INTO v_inv_senuli FROM public.fee_invoices WHERE invoice_number = 'INV-2026-1002' LIMIT 1;
  SELECT id INTO v_inv_nethmi FROM public.fee_invoices WHERE invoice_number = 'INV-2026-1003' LIMIT 1;
  SELECT id INTO v_inv_dinuth FROM public.fee_invoices WHERE invoice_number = 'INV-2026-1004' LIMIT 1;
  SELECT id INTO v_inv_methuli FROM public.fee_invoices WHERE invoice_number = 'INV-2026-1005' LIMIT 1;
  SELECT id INTO v_inv_activity FROM public.fee_invoices WHERE invoice_number = 'INV-2026-1006' LIMIT 1;

  -- Payment ledger entries for the paid invoices
  IF v_inv_nethmi IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.payments WHERE invoice_id = v_inv_nethmi
  ) THEN
    INSERT INTO public.payments (
      invoice_id, student_id, amount, currency, status, payment_method,
      reference_no, receipt_number, paid_at, notes
    )
    VALUES (
      v_inv_nethmi,
      v_student_nethmi,
      18500.00,
      'LKR',
      'paid',
      'bank_transfer',
      'BANK-20261220-001',
      'RCP-20261220-A10003',
      now() - INTERVAL '8 days',
      'Term 1 tuition settled via bank transfer.'
    );
  END IF;

  IF v_inv_dinuth IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.payments WHERE invoice_id = v_inv_dinuth
  ) THEN
    INSERT INTO public.payments (
      invoice_id, student_id, amount, currency, status, payment_method,
      reference_no, receipt_number, paid_at, notes
    )
    VALUES (
      v_inv_dinuth,
      v_student_dinuth,
      18500.00,
      'LKR',
      'paid',
      'cash',
      'CASH-20261227-004',
      'RCP-20261227-A10004',
      now() - INTERVAL '3 days',
      'Term 1 tuition paid in cash at the office.'
    );
  END IF;

  IF v_inv_activity IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.payments WHERE invoice_id = v_inv_activity
  ) THEN
    INSERT INTO public.payments (
      invoice_id, student_id, amount, currency, status, payment_method,
      reference_no, receipt_number, paid_at, notes
    )
    VALUES (
      v_inv_activity,
      v_student_aarav,
      2500.00,
      'LKR',
      'paid',
      'card',
      'CH-ACT-2026-001',
      'RCP-20261229-A10006',
      now() - INTERVAL '2 days',
      'Art & Craft Activity Fee settled by card.'
    );
  END IF;

  -- --------------------------------------------------------------------------
  -- 9. Gallery: 2 albums with sample image metadata entries
  --    storage_path must start with "<album_id>/"
  -- --------------------------------------------------------------------------
  SELECT id INTO v_album_little_artists
  FROM public.gallery_albums
  WHERE title = 'Little Artists Day'
  ORDER BY created_at
  LIMIT 1;

  IF v_album_little_artists IS NULL THEN
    INSERT INTO public.gallery_albums (title, description, event_date, is_published)
    VALUES (
      'Little Artists Day',
      'Snapshots from our creative morning of painting, clay and storytelling in the Activity Hall.',
      CURRENT_DATE - 7,
      true
    )
    RETURNING id INTO v_album_little_artists;
  ELSE
    UPDATE public.gallery_albums
    SET
      description = COALESCE(NULLIF(description, ''), 'Snapshots from our creative morning of painting, clay and storytelling in the Activity Hall.'),
      event_date = COALESCE(event_date, CURRENT_DATE - 7),
      is_published = true,
      updated_at = now()
    WHERE id = v_album_little_artists;
  END IF;

  SELECT id INTO v_album_sports_day
  FROM public.gallery_albums
  WHERE title = 'Sports Day 2026'
  ORDER BY created_at
  LIMIT 1;

  IF v_album_sports_day IS NULL THEN
    INSERT INTO public.gallery_albums (title, description, event_date, is_published)
    VALUES (
      'Sports Day 2026',
      'Highlights from last year’s Sports Day races and relay games on the community grounds.',
      CURRENT_DATE - 45,
      false
    )
    RETURNING id INTO v_album_sports_day;
  ELSE
    UPDATE public.gallery_albums
    SET
      event_date = COALESCE(event_date, CURRENT_DATE - 45),
      updated_at = now()
    WHERE id = v_album_sports_day;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gallery_images
    WHERE album_id = v_album_little_artists
      AND caption = 'Children painting during Little Artists Day'
  ) THEN
    INSERT INTO public.gallery_images (album_id, storage_path, caption, is_published)
    VALUES (
      v_album_little_artists,
      format('%s/%s.jpg', v_album_little_artists, gen_random_uuid()),
      'Children painting during Little Artists Day',
      true
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gallery_images
    WHERE album_id = v_album_little_artists
      AND caption = 'Story time after the art session'
  ) THEN
    INSERT INTO public.gallery_images (album_id, storage_path, caption, is_published)
    VALUES (
      v_album_little_artists,
      format('%s/%s.jpg', v_album_little_artists, gen_random_uuid()),
      'Story time after the art session',
      true
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gallery_images
    WHERE album_id = v_album_little_artists
      AND caption = 'Handprint crafts on display in the Activity Hall'
  ) THEN
    INSERT INTO public.gallery_images (album_id, storage_path, caption, is_published)
    VALUES (
      v_album_little_artists,
      format('%s/%s.jpg', v_album_little_artists, gen_random_uuid()),
      'Handprint crafts on display in the Activity Hall',
      true
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gallery_images
    WHERE album_id = v_album_sports_day
      AND caption = 'Warm-up stretches before the races'
  ) THEN
    INSERT INTO public.gallery_images (album_id, storage_path, caption, is_published)
    VALUES (
      v_album_sports_day,
      format('%s/%s.jpg', v_album_sports_day, gen_random_uuid()),
      'Warm-up stretches before the races',
      false
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gallery_images
    WHERE album_id = v_album_sports_day
      AND caption = 'Parents cheering at the finish line'
  ) THEN
    INSERT INTO public.gallery_images (album_id, storage_path, caption, is_published)
    VALUES (
      v_album_sports_day,
      format('%s/%s.jpg', v_album_sports_day, gen_random_uuid()),
      'Parents cheering at the finish line',
      false
    );
  END IF;

  RAISE NOTICE 'Seed completed: 4 staff, 3 classes, 10 students, 6 announcements, 5 events, 8 learning materials, 4 fee structures, 6 invoices, 3 payments, 2 gallery albums (admin=%, staff=%, parent=%).',
    v_admin_profile_id, v_staff_profile_id, v_parent_profile_id;
END $$;
